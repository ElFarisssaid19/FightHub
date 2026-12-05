<?php

namespace App\Support;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\Encoders\WebpEncoder;
use Intervention\Image\Exceptions\ImageException;
use Intervention\Image\ImageManager;
use Intervention\Image\Interfaces\ImageInterface;

/**
 * Fighter photos and club logos: every upload is converted to WebP on the public disk,
 * under a random name (a replaced image gets a new URL, so browsers never show a stale one).
 *
 * - Fighter photo: 600x600 square crop (`fighters/{uuid}.webp`) and a 160x160 thumbnail
 *   next to it (`fighters/{uuid}-thumb.webp`). Only the photo path is stored.
 * - Club logo: fitted into 400x400 without cropping, transparent padding (`clubs/{uuid}.webp`).
 */
class ImageStorage
{
    public const string DISK = 'public';

    public const int PHOTO_SIZE = 600;

    public const int THUMBNAIL_SIZE = 160;

    public const int LOGO_SIZE = 400;

    private const int QUALITY = 82;

    public function __construct(private ?ImageManager $manager = null)
    {
        $this->manager ??= ImageManager::usingDriver(Driver::class);
    }

    /**
     * Store a fighter photo and its thumbnail; returns the photo path.
     */
    public function storeFighterPhoto(UploadedFile $file): string
    {
        $path = 'fighters/'.Str::uuid7().'.webp';
        $image = $this->decode($file, 'photo')->cover(self::PHOTO_SIZE, self::PHOTO_SIZE);

        $this->disk()->put($path, (string) $image->encode(new WebpEncoder(self::QUALITY, strip: true)));

        $thumbnail = $image->cover(self::THUMBNAIL_SIZE, self::THUMBNAIL_SIZE);
        $this->disk()->put(self::thumbnailPath($path), (string) $thumbnail->encode(new WebpEncoder(self::QUALITY, strip: true)));

        return $path;
    }

    /**
     * Store a club logo; returns its path.
     */
    public function storeClubLogo(UploadedFile $file): string
    {
        $path = 'clubs/'.Str::uuid7().'.webp';
        $image = $this->decode($file, 'logo')->contain(self::LOGO_SIZE, self::LOGO_SIZE, 'rgba(0, 0, 0, 0)');

        $this->disk()->put($path, (string) $image->encode(new WebpEncoder(self::QUALITY, strip: true)));

        return $path;
    }

    /**
     * Delete a stored image (and the thumbnail of a fighter photo).
     */
    public function delete(?string $path): void
    {
        if ($path === null || $path === '') {
            return;
        }

        $this->disk()->delete([$path, self::thumbnailPath($path)]);
    }

    /**
     * Absolute public URL of a stored image, or null.
     */
    public static function url(?string $path): ?string
    {
        return $path ? url(Storage::disk(self::DISK)->url($path)) : null;
    }

    /**
     * Path of the thumbnail stored next to a fighter photo.
     */
    public static function thumbnailPath(string $path): string
    {
        return preg_replace('/\.webp$/', '-thumb.webp', $path);
    }

    /**
     * Decode an upload; an unreadable image is a validation error on the field.
     *
     * @throws ValidationException
     */
    private function decode(UploadedFile $file, string $field): ImageInterface
    {
        try {
            return $this->manager->decodePath($file->getRealPath());
        } catch (ImageException) {
            throw ValidationException::withMessages([
                $field => 'Cette image n’a pas pu être lue. Essayez un autre fichier JPG, PNG ou WebP.',
            ]);
        }
    }

    private function disk(): Filesystem
    {
        return Storage::disk(self::DISK);
    }
}
