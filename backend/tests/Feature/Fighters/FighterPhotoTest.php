<?php

use App\Models\Fighter;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    $this->coach = User::factory()->coach()->create();
    $this->fighter = Fighter::factory()->for($this->coach->club)->create();
});

/**
 * Width, height and MIME type of a stored image.
 *
 * @return array{0: int, 1: int, mime: string}
 */
function storedImageSize(string $path): array
{
    return getimagesizefromstring(Storage::disk('public')->get($path));
}

it('converts the photo to a 600x600 WebP square and a 160x160 thumbnail', function () {
    $response = $this->actingAs($this->coach)
        ->post("/api/fighters/{$this->fighter->id}/photo", ['photo' => UploadedFile::fake()->image('portrait.jpg', 900, 1200)], ['Accept' => 'application/json'])
        ->assertOk();

    $path = $this->fighter->fresh()->photo_path;
    $thumbnail = str_replace('.webp', '-thumb.webp', $path);

    expect($path)->toStartWith('fighters/')->toEndWith('.webp');
    Storage::disk('public')->assertExists([$path, $thumbnail]);
    expect(storedImageSize($path))->toMatchArray([0 => 600, 1 => 600, 'mime' => 'image/webp'])
        ->and(storedImageSize($thumbnail))->toMatchArray([0 => 160, 1 => 160, 'mime' => 'image/webp']);

    $response->assertJsonPath('data.photo_url', url(Storage::disk('public')->url($path)))
        ->assertJsonPath('data.photo_thumb_url', url(Storage::disk('public')->url($thumbnail)));
    expect($response->json('data.photo_url'))->toStartWith('http');
});

it('accepts PNG and WebP uploads', function (string $name) {
    $this->actingAs($this->coach)
        ->post("/api/fighters/{$this->fighter->id}/photo", ['photo' => UploadedFile::fake()->image($name, 400, 300)], ['Accept' => 'application/json'])
        ->assertOk();
})->with(['photo.png', 'photo.webp']);

it('deletes the old files when the photo is replaced', function () {
    $this->actingAs($this->coach)->post("/api/fighters/{$this->fighter->id}/photo", ['photo' => UploadedFile::fake()->image('a.jpg', 300, 300)], ['Accept' => 'application/json']);
    $oldPath = $this->fighter->fresh()->photo_path;

    $this->actingAs($this->coach)->post("/api/fighters/{$this->fighter->id}/photo", ['photo' => UploadedFile::fake()->image('b.jpg', 300, 300)], ['Accept' => 'application/json'])->assertOk();

    $newPath = $this->fighter->fresh()->photo_path;
    expect($newPath)->not->toBe($oldPath);
    Storage::disk('public')->assertMissing([$oldPath, str_replace('.webp', '-thumb.webp', $oldPath)]);
    Storage::disk('public')->assertExists($newPath);
});

it('keeps the files when the fighter is archived and deletes them when it is removed for good', function () {
    $this->actingAs($this->coach)->post("/api/fighters/{$this->fighter->id}/photo", ['photo' => UploadedFile::fake()->image('a.jpg', 300, 300)], ['Accept' => 'application/json']);
    $path = $this->fighter->fresh()->photo_path;

    $this->fighter->fresh()->delete();
    Storage::disk('public')->assertExists($path);

    $this->fighter->fresh()->forceDelete();
    Storage::disk('public')->assertMissing([$path, str_replace('.webp', '-thumb.webp', $path)]);
});

it('accepts the photo in the multipart creation request', function () {
    $response = $this->actingAs($this->coach)
        ->post('/api/fighters', [...validFighterPayload(), 'photo' => UploadedFile::fake()->image('new.jpg', 640, 480)], ['Accept' => 'application/json'])
        ->assertCreated();

    $path = Fighter::find($response->json('data.id'))->photo_path;
    Storage::disk('public')->assertExists($path);
    expect(storedImageSize($path))->toMatchArray([0 => 600, 1 => 600]);
});

it('refuses invalid uploads with French messages', function (Closure $file, string $message) {
    $this->actingAs($this->coach)
        ->post("/api/fighters/{$this->fighter->id}/photo", ['photo' => $file()], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['photo' => $message]);

    expect(Storage::disk('public')->allFiles())->toBeEmpty();
})->with([
    'too big' => [fn () => UploadedFile::fake()->image('big.jpg', 800, 800)->size(3073), 'La photo ne doit pas dépasser 3 Mo.'],
    'pdf' => [fn () => UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf'), 'La photo doit être une image JPG, PNG ou WebP.'],
    'gif' => [fn () => UploadedFile::fake()->image('anim.gif', 300, 300), 'La photo doit être une image JPG, PNG ou WebP.'],
    'too small' => [fn () => UploadedFile::fake()->image('tiny.jpg', 50, 50), 'La photo doit mesurer entre 100 et 8000 pixels de côté.'],
]);

it('requires a photo', function () {
    $this->actingAs($this->coach)
        ->postJson("/api/fighters/{$this->fighter->id}/photo")
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['photo' => 'Choisissez la photo.']);
});

it('refuses a photo for an archived fighter', function () {
    $this->fighter->delete();

    $this->actingAs($this->coach)
        ->post("/api/fighters/{$this->fighter->id}/photo", ['photo' => UploadedFile::fake()->image('a.jpg', 300, 300)], ['Accept' => 'application/json'])
        ->assertConflict();

    expect(Storage::disk('public')->allFiles())->toBeEmpty();
});
