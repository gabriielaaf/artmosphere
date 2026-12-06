import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { OpenLibraryRequestError, BOOK_PAGE_SIZE, BOOK_MAX_PAGES, searchOpenLibraryBooks, getOpenLibraryWork, getOpenLibrarySubject, searchOpenLibraryAuthors, getOpenLibraryAuthor, getOpenLibraryAuthorWorks, getOpenLibraryAuthorReferences } from "../clients/openlibrary.client";
import { mapOpenLibraryBookSummary, mapOpenLibraryWork, mapOpenLibrarySubjectWork, mapOpenLibraryAuthor, mapOpenLibraryAuthorSummary, mapOpenLibraryPage } from "../mappers/openlibrary.mapper";
import { bookIdSchema, authorIdSchema, bookPaginationSchema, bookSearchSchema, bookDiscoverSchema, authorSearchSchema } from "../schemas/book.schemas";
import type { BookDetails, AuthorDetails, AuthorSearchResult } from "../types/book.types"; import type { BookDetails as BookDetailsResponse, AuthorDetails as AuthorDetailsResponse, AuthorSummary, AuthorWorksResponse, PaginatedResponse } from "../../shared/types/cultural.types";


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

function toAuthorResponse<T extends AuthorDetails | AuthorSearchResult>(
    author: T
) {
    const { external_reference, ...data } = author;

    return {
        ...data,
        id: external_reference.external_id,
    };
}

function buildPage<T, R>(items: T[], total: number, page: number, mapper: (item: T) => R | null): PaginatedResponse<R> {

    const result = mapOpenLibraryPage(
        items,
        total,
        page,
        BOOK_PAGE_SIZE,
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

function quoteSearchTerm(value: string): string {
    return `"${value.replace(/[\\"]/g, "\\$&")}"`;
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

    const terms: string[] = [];

    if (query) {
        terms.push(`title:${quoteSearchTerm(query)}`);
    }

    if (author) {
        terms.push(`author:${quoteSearchTerm(author)}`);
    }

    if (subject) {
        terms.push(`subject:${quoteSearchTerm(subject)}`);
    }

    if (language) {
        terms.push(`language:${language}`);
    }

    if (year) {
        terms.push(`first_publish_year:${year}`);
    }

    const response = await searchOpenLibraryBooks(
        c.env,
        terms.join(" AND "),
        page,
        c.executionCtx
    );

    return c.json(
        buildPage(
            response.docs,
            response.numFound ?? response.num_found ?? 0,
            page,
            (item) => {
                const book = mapOpenLibraryBookSummary(item);

                return book ? toBookResponse(book) : null;
            }
        )
    );
});

// Discover books by subject

books.get("/discover", async (c) => {
    const validation = bookDiscoverSchema.safeParse(c.req.query());

    if (!validation.success) {
        return c.json({
            error: "Invalid book discovery parameters",
        }, 400);
    }

    const { subject, page } = validation.data;

    const response = await getOpenLibrarySubject(
        c.env,
        subject,
        page
    );

    return c.json(
        buildPage(
            response.works,
            response.work_count,
            page,
            (item) => {
                const book = mapOpenLibrarySubjectWork(item);

                return book ? toBookResponse(book) : null;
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

    const response = await searchOpenLibraryAuthors(
        c.env,
        quoteSearchTerm(query),
        page,
        c.executionCtx
    );

    return c.json(
        buildPage(
            response.docs,
            response.numFound,
            page,
            (item) => {
                const author = mapOpenLibraryAuthorSummary(item);

                return author ? toAuthorResponse(author) satisfies AuthorSummary : null;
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

    const response = await getOpenLibraryAuthor(
        c.env,
        validation.data
    );

    const author = mapOpenLibraryAuthor(response);

    if (!author) {
        return c.json({
            error: "Invalid author data",
        }, 502);
    }

    return c.json(toAuthorResponse(author) satisfies AuthorDetailsResponse);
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

    const response = await getOpenLibraryAuthorWorks(
        c.env,
        idValidation.data,
        page
    );

    return c.json({
        id: idValidation.data,
        ...buildPage(
            response.entries,
            response.size,
            page,
            (item) => {
                const book = mapOpenLibraryWork(item);

                return book ? toBookResponse(book) : null;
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

    const response = await getOpenLibraryWork(
        c.env,
        validation.data
    );

    const book = mapOpenLibraryWork(response);

    if (!book) {
        return c.json({
            error: "Invalid book data",
        }, 502);
    }

    // Retrieve author names using a single batch request.
    const authorIds = [...new Set(
        book.authors.flatMap((author) =>
            author.external_reference
                ? [author.external_reference.external_id]
                : []
        )
    )].slice(0, 50);

    if (authorIds.length > 0) {
        try {
            const response = await getOpenLibraryAuthorReferences(
                c.env,
                authorIds
            );

            const authors = new Map<string, string>();

            for (const item of response.docs) {
                const author = mapOpenLibraryAuthorSummary(item);

                if (author) {
                    authors.set(
                        author.external_reference.external_id,
                        author.name
                    );
                }
            }

            book.authors = book.authors.map((author) => ({
                ...author,
                name: author.external_reference
                    ? authors.get(
                        author.external_reference.external_id
                    ) ?? author.name
                    : author.name,
            }));
        } catch (error) {
            // Keep book details available if author lookup fails.
            console.warn("Unable to retrieve book author names", error);
        }
    }

    return c.json(toBookResponse(book));
});

// Error handling

books.onError((error, c) => {
    console.error("Books API error:", error);

    if (error instanceof OpenLibraryRequestError) {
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