import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { bookIdSchema, authorIdSchema, bookPaginationSchema, bookSearchSchema, bookDiscoverSchema, authorSearchSchema } from "../schemas/book.schemas";
import type { BookDetails, AuthorDetails, AuthorSearchResult } from "../types/book.types";
import type { BookSummary, BookDetails as BookDetailsResponse, AuthorDetails as AuthorDetailsResponse, AuthorSummary, AuthorWorksResponse, PaginatedResponse } from "../../shared/types/cultural.types";
import { HardcoverRequestError, HARDCOVER_PAGE_SIZE, BOOK_MAX_PAGES, searchHardcoverBooks, searchHardcoverAuthors, discoverHardcoverBooks, getHardcoverBook, getHardcoverAuthor, getHardcoverAuthorWorks } from "../clients/hardcover.client";
import { mapHardcoverBook, mapHardcoverAuthorSummary, mapHardcoverPage, mapHardcoverBookDetails, mapHardcoverAuthorDetails } from "../mappers/hardcover.mapper";
import { getBookGenreArtwork } from "../services/book-genres.service";

const books = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

books.use("*", requireAuth);

// Genre artwork

books.get("/genres/artwork", async c => {
    const genres = await getBookGenreArtwork(c.env);

    return c.json({ genres });
});

// Response helpers

function toBookResponse(book: BookDetails): BookDetailsResponse {
    const { external_reference, authors, ...data } = book;

    return {
        ...data,
        id: external_reference.external_id,
        authors: authors.map((author) => ({
            id: author.external_reference?.external_id ?? null,
            name: author.name,
        })),
    };
}

function toBookSummaryResponse(book: BookDetails): BookSummary {
    return {
        id: book.external_reference.external_id,
        type: "book",
        title: book.title,
        image_url: book.image_url,
        release_date: book.release_date,
        authors: book.authors.map(author => ({
            id: author.external_reference?.external_id ?? null,
            name: author.name,
        })),
    };
}

function toAuthorResponse<T extends AuthorDetails | AuthorSearchResult>(
    author: T
) {
    const { external_reference, ...data } = author;

    return {
        ...data,
        id: external_reference.external_id,
    };
}

function buildPage<T, R>(
    items: T[],
    total: number,
    page: number,
    mapper: (item: T) => R | null
): PaginatedResponse<R> {
    const result = mapHardcoverPage(
        items,
        total,
        page,
        HARDCOVER_PAGE_SIZE,
        mapper
    );

    return {
        ...result,
        total_pages: Math.min(
            result.total_pages,
            BOOK_MAX_PAGES
        ),
    };
}

// Search books

books.get("/search", async (c) => {
    const validation = bookSearchSchema.safeParse(c.req.query());

    if (!validation.success) {
        return c.json({
            error: "Invalid book search parameters",
        }, 400);
    }

    const { query, author, subject, language, year, page } = validation.data;

    if ((!query && !subject) || author || language || year) {
        return c.json({
            error: "Unsupported book search filters",
        }, 400);
    }

    const response = await searchHardcoverBooks(
        c.env,
        query ?? "",
        page,
        subject
    );

    return c.json(
        buildPage(
            response.hits.map(hit => hit.document),
            response.found,
            page,
            (item) => {
                const book = mapHardcoverBook(item);

                return book ? toBookSummaryResponse(book) : null;
            }
        )
    );
});

// Discover books by genre

books.get("/discover", async (c) => {
    const validation = bookDiscoverSchema.safeParse(c.req.query());

    if (!validation.success) {
        return c.json({
            error: "Invalid book discovery parameters",
        }, 400);
    }

    const { subject, page } = validation.data;

    const response = await discoverHardcoverBooks(
        c.env,
        subject,
        page
    );

    return c.json(
        buildPage(
            response.hits.map(hit => hit.document),
            response.found,
            page,
            (item) => {
                const book = mapHardcoverBook(item);

                return book ? toBookSummaryResponse(book) : null;
            }
        )
    );
});

// Search authors

books.get("/authors/search", async (c) => {
    const validation = authorSearchSchema.safeParse(c.req.query());

    if (!validation.success) {
        return c.json({
            error: "Invalid author search parameters",
        }, 400);
    }

    const { query, page } = validation.data;

    const response = await searchHardcoverAuthors(
        c.env,
        query,
        page
    );

    return c.json(
        buildPage(
            response.hits.map(hit => hit.document),
            response.found,
            page,
            (item) => {
                const author = mapHardcoverAuthorSummary(item);

                return author
                    ? toAuthorResponse(author) satisfies AuthorSummary
                    : null;
            }
        )
    );
});

// Author details

books.get("/authors/:id", async (c) => {
    const validation = authorIdSchema.safeParse(c.req.param("id"));

    if (!validation.success) {
        return c.json({
            error: "Invalid author ID",
        }, 400);
    }

    const response = await getHardcoverAuthor(
        c.env,
        validation.data
    );

    const author = mapHardcoverAuthorDetails(response);

    if (!author) {
        return c.json({
            error: "Invalid author data",
        }, 502);
    }

    return c.json(
        toAuthorResponse(author) satisfies AuthorDetailsResponse
    );
});

// Author bibliography

books.get("/authors/:id/works", async (c) => {
    const idValidation = authorIdSchema.safeParse(c.req.param("id"));
    const queryValidation = bookPaginationSchema.safeParse(c.req.query());

    if (!idValidation.success || !queryValidation.success) {
        return c.json({
            error: "Invalid author bibliography parameters",
        }, 400);
    }

    const { page } = queryValidation.data;

    const response = await getHardcoverAuthorWorks(
        c.env,
        idValidation.data,
        page
    );

    return c.json({
        id: idValidation.data,
        ...buildPage(
            response.books,
            response.books_aggregate.aggregate?.count ?? 0,
            page,
            (item) => {
                const book = mapHardcoverBookDetails(item);

                return book ? toBookSummaryResponse(book) : null;
            }
        ),
    } satisfies AuthorWorksResponse);
});

// Book details

books.get("/:id", async (c) => {
    const validation = bookIdSchema.safeParse(c.req.param("id"));

    if (!validation.success) {
        return c.json({
            error: "Invalid book ID",
        }, 400);
    }

    const response = await getHardcoverBook(
        c.env,
        validation.data
    );

    const book = mapHardcoverBookDetails(response);

    if (!book) {
        return c.json({
            error: "Invalid book data",
        }, 502);
    }

    return c.json(toBookResponse(book));
});

// Error handling

books.onError((error, c) => {
    console.error("Books API error:", error);

    if (error instanceof HardcoverRequestError) {
        if (error.status === 400) {
            return c.json({
                error: "Invalid book parameters",
            }, 400);
        }

        if (error.status === 404) {
            return c.json({
                error: "Resource not found",
            }, 404);
        }

        if (error.status === 429) {
            return c.json({
                error: "Too many requests. Please try again later",
            }, 429);
        }

        if (error.status === 503 || error.status === null) {
            return c.json({
                error: "Book service temporarily unavailable",
            }, 503);
        }

        return c.json({
            error: "Failed to retrieve book data",
        }, 502);
    }

    return c.json({
        error: "Internal server error",
    }, 500);
});

export default books;