import { searchHardcoverBooks } from "../clients/hardcover.client";
import { mapHardcoverBook } from "../mappers/hardcover.mapper";
import { BOOK_PREFERENCE_GENRES } from "../../shared/types/preferences.types";
import type { HardcoverBookDocument } from "../types/hardcover.types";

type BookGenre = typeof BOOK_PREFERENCE_GENRES[number];

interface BookGenreArtwork {
    id: BookGenre;
    image_url: string | null;
    book_id: string | null;
    book_title: string | null;
    author_name: string | null;
}

type BookChoice = {
    title: string;
    author: string;
};

const CACHE_KEY = "hardcover:v2:book-genre-artwork";
const PREVIOUS_CACHE_KEY = "hardcover:v1:book-genre-artwork";

const CACHE_TTL = 24 * 60 * 60;
const RETRY_TTL = 5 * 60;

// Genres with approved artwork

const APPROVED_GENRES = new Set<BookGenre>([
    "fiction",
    "fantasy",
    "science_fiction",
    "mystery",
    "history",
    "biography",
    "poetry",
]);

// Representative books for each genre

const BOOKS: Record<BookGenre, BookChoice[]> = {
    fiction: [
        { title: "The Great Gatsby", author: "F. Scott Fitzgerald" },
        { title: "Normal People", author: "Sally Rooney" },
    ],
    fantasy: [
        { title: "Harry Potter and the Philosopher's Stone", author: "J. K. Rowling" },
        { title: "The Name of the Wind", author: "Patrick Rothfuss" },
    ],
    science_fiction: [
        { title: "Dune", author: "Frank Herbert" },
        { title: "The Martian", author: "Andy Weir" },
    ],
    romance: [
        { title: "The Notebook", author: "Nicholas Sparks" },
        { title: "Me Before You", author: "Jojo Moyes" },
    ],
    mystery: [
        { title: "The Silent Patient", author: "Alex Michaelides" },
        { title: "The Thursday Murder Club", author: "Richard Osman" },
    ],
    horror: [
        { title: "The Shining", author: "Stephen King" },
        { title: "Dracula", author: "Bram Stoker" },
    ],
    history: [
        { title: "Sapiens", author: "Yuval Noah Harari" },
        { title: "The Silk Roads", author: "Peter Frankopan" },
    ],
    biography: [
        { title: "Steve Jobs", author: "Walter Isaacson" },
        { title: "Einstein", author: "Walter Isaacson" },
    ],
    adventure: [
        { title: "The Hobbit", author: "J. R. R. Tolkien" },
        { title: "The Hobbit, or There and Back Again", author: "J. R. R. Tolkien" },
        { title: "Treasure Island", author: "Robert Louis Stevenson" },
    ],
    poetry: [
        { title: "Milk and Honey", author: "Rupi Kaur" },
        { title: "The Sun and Her Flowers", author: "Rupi Kaur" },
    ],
    thriller: [
        { title: "Gone Girl", author: "Gillian Flynn" },
        { title: "The Girl on the Train", author: "Paula Hawkins" },
    ],
    young_adult: [
        { title: "The Hunger Games", author: "Suzanne Collins" },
        { title: "The Fault in Our Stars", author: "John Green" },
    ],
    historical_fiction: [
        { title: "The Book Thief", author: "Markus Zusak" },
        { title: "All the Light We Cannot See", author: "Anthony Doerr" },
    ],
    self_help: [
        { title: "Atomic Habits", author: "James Clear" },
        { title: "The Power of Habit", author: "Charles Duhigg" },
    ],
    psychology: [
        { title: "Thinking, Fast and Slow", author: "Daniel Kahneman" },
        { title: "The Psychology of Money", author: "Morgan Housel" },
    ],
    philosophy: [
        { title: "Meditations", author: "Marcus Aurelius" },
        { title: "Sophie's World", author: "Jostein Gaarder" },
    ],
    manga: [
        { title: "Death Note, Vol. 1", author: "Tsugumi Ohba" },
        { title: "Death Note", author: "Tsugumi Ohba" },
        { title: "Naruto, Vol. 1", author: "Masashi Kishimoto" },
    ],
    classics: [
        { title: "Little Women", author: "Louisa May Alcott" },
        { title: "Pride and Prejudice", author: "Jane Austen" },
    ],
};

// Normalize titles and author names

function normalize(value: string) {
    return value
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, "");
}

// Get artwork for a specific genre

async function getArtwork(
    env: Env,
    genre: BookGenre,
    usedIds: Set<string>,
    usedImages: Set<string>
): Promise<BookGenreArtwork> {

    function findCandidate(
        documents: HardcoverBookDocument[],
        preferred: BookChoice
    ): BookGenreArtwork | null {

        for (const document of documents) {

            const book = mapHardcoverBook(document);

            if (!book?.image_url) continue;

            const id = book.external_reference.external_id;

            if (
                usedIds.has(id) ||
                usedImages.has(book.image_url)
            ) {
                continue;
            }

            // Validate book title

            const title = normalize(
                book.title.split(":")[0]
            );

            const expectedTitle = normalize(
                preferred.title.split(":")[0]
            );

            // Validate book author

            const matchesAuthor = book.authors.some(
                author =>
                    normalize(author.name ?? "") ===
                    normalize(preferred.author)
            );

            if (
                title !== expectedTitle ||
                !matchesAuthor
            ) {
                continue;
            }

            return {
                id: genre,
                image_url: book.image_url,
                book_id: id,
                book_title: book.title,
                author_name: book.authors
                    .map(author => author.name)
                    .join(", ") || null,
            };
        }

        return null;
    }

    // Search curated books and alternatives

    for (const preferred of BOOKS[genre]) {

        const queries = [
            `${preferred.title} ${preferred.author}`,
            preferred.title,
        ];

        for (const query of queries) {

            try {
                const response = await searchHardcoverBooks(
                    env,
                    query
                );

                const artwork = findCandidate(
                    response.hits.map(hit => hit.document),
                    preferred
                );

                if (artwork) return artwork;

            } catch (error) {
                console.warn(
                    "Book genre artwork search failed",
                    genre,
                    error
                );
            }
        }
    }

    // Preserve genre without artwork

    return {
        id: genre,
        image_url: null,
        book_id: null,
        book_title: null,
        author_name: null,
    };
}

// Get book genre artwork

export async function getBookGenreArtwork(
    env: Env
): Promise<BookGenreArtwork[]> {

    let previous: BookGenreArtwork[] = [];

    // Check current and previous cache

    try {
        const cached = await env.CULTURAL_CACHE.get<BookGenreArtwork[]>(
            CACHE_KEY,
            "json"
        );

        if (cached !== null) return cached;

        previous = await env.CULTURAL_CACHE.get<BookGenreArtwork[]>(
            PREVIOUS_CACHE_KEY,
            "json"
        ) ?? [];

    } catch (error) {
        console.warn(
            "Book genre artwork cache read failed",
            error
        );
    }

    const artwork = new Map<BookGenre, BookGenreArtwork>();

    const usedIds = new Set<string>();
    const usedImages = new Set<string>();

    // Store artwork and prevent duplicates

    function remember(item: BookGenreArtwork) {
        artwork.set(item.id, item);

        if (item.book_id !== null) {
            usedIds.add(item.book_id);
        }

        if (item.image_url !== null) {
            usedImages.add(item.image_url);
        }
    }

    // Preserve approved artwork

    for (const item of previous) {

        if (
            APPROVED_GENRES.has(item.id) &&
            item.image_url &&
            item.book_id
        ) {
            remember(item);
        }
    }

    // Retrieve new and missing artwork

    for (const genre of BOOK_PREFERENCE_GENRES) {

        if (artwork.has(genre)) continue;

        const item = await getArtwork(
            env,
            genre,
            usedIds,
            usedImages
        );

        remember(item);
    }

    // Preserve original genre order

    const result = BOOK_PREFERENCE_GENRES.map(
        genre => artwork.get(genre)!
    );

    // Cache genre artwork

    try {
        await env.CULTURAL_CACHE.put(
            CACHE_KEY,
            JSON.stringify(result),
            {
                expirationTtl: result.some(item => !item.image_url)
                    ? RETRY_TTL
                    : CACHE_TTL,
            }
        );

    } catch (error) {
        console.warn(
            "Book genre artwork cache write failed",
            error
        );
    }

    return result;
}