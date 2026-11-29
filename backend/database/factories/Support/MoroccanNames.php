<?php

namespace Database\Factories\Support;

use App\Enums\Sex;

/**
 * Realistic Moroccan first and last names for demo data and factories.
 */
class MoroccanNames
{
    /**
     * @var list<string>
     */
    public const array MALE_FIRST_NAMES = [
        'Mohamed', 'Youssef', 'Ayoub', 'Hamza', 'Amine', 'Mehdi', 'Omar', 'Anas', 'Achraf', 'Ilyas',
        'Zakaria', 'Soufiane', 'Yassine', 'Hicham', 'Rachid', 'Karim', 'Adil', 'Othmane', 'Badr',
        'Walid', 'Imad', 'Nabil', 'Reda', 'Ismail', 'Abdelilah', 'Said', 'Khalid', 'Ali', 'Marouane',
        'Bilal', 'Taha', 'Saad', 'Ibrahim', 'Abderrahim', 'Noureddine', 'Hassan', 'Tarik', 'Jawad',
    ];

    /**
     * @var list<string>
     */
    public const array FEMALE_FIRST_NAMES = [
        'Fatima Zahra', 'Khadija', 'Salma', 'Imane', 'Meryem', 'Aya', 'Hajar', 'Sara', 'Nour', 'Houda',
        'Asmae', 'Chaimae', 'Oumaima', 'Kawtar', 'Hiba', 'Ghita', 'Yasmine', 'Zineb', 'Loubna', 'Siham',
        'Najat', 'Rim', 'Ikram', 'Wiam', 'Malak', 'Dounia', 'Nadia', 'Samira', 'Hanane', 'Soukaina',
    ];

    /**
     * @var list<string>
     */
    public const array LAST_NAMES = [
        'El Amrani', 'Benali', 'El Idrissi', 'Alaoui', 'Bennani', 'Tazi', 'El Fassi', 'Berrada',
        'Chraibi', 'Ouazzani', 'El Mansouri', 'Lahlou', 'Benjelloun', 'Kettani', 'Saidi', 'Ait Ali',
        'Ait Brahim', 'Ouali', 'Boukhari', 'El Ouardi', 'Zouhair', 'Hajji', 'Naciri', 'Belkadi',
        'Moutawakil', 'Rifai', 'Sbai', 'Ziani', 'El Khayat', 'Bouzidi', 'Amzil', 'Oubella', 'Id Ouaziz',
        'Lamrini', 'Benkirane', 'El Hilali', 'Fikri', 'Daoudi', 'Ennaji', 'Chafik', 'Raji', 'Ait Lhaj',
    ];

    /**
     * A random first name for the given sex.
     */
    public static function firstName(Sex $sex): string
    {
        return fake()->randomElement($sex === Sex::Female ? self::FEMALE_FIRST_NAMES : self::MALE_FIRST_NAMES);
    }

    /**
     * A random last name.
     */
    public static function lastName(): string
    {
        return fake()->randomElement(self::LAST_NAMES);
    }

    /**
     * A random full name ("Youssef El Amrani").
     */
    public static function fullName(?Sex $sex = null): string
    {
        return self::firstName($sex ?? fake()->randomElement(Sex::cases())).' '.self::lastName();
    }

    /**
     * A random Moroccan mobile number ("0612345678").
     */
    public static function phone(): string
    {
        return fake()->randomElement(['06', '07']).fake()->numerify('########');
    }
}
