// Book metadata lookups from Google Books and Open Library.

export interface BookSearchResult {
  title: string;
  author: string;
  coverImage: string;
  description: string;
  genre: string;
  isbn: string;
  publicationYear: string;
  totalPages: number;
}

export interface ExternalBookResult {
  externalId: string;
  title: string;
  author: string;
  coverImage: string;
  description: string;
  genre: string;
  isbn: string;
  publicationYear: string;
  totalPages: number;
}

function cleanCoverUrl(url?: string): string {
  if (!url) return "";
  return url.replace(/^http:\/\//i, "https://").replace("&edge=curl", "");
}

// Google Books first, then Open Library as a fallback.
export async function searchBooks(query: string): Promise<BookSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const isIsbn = /^(97(8|9))?\d{9}(\d|X)$/i.test(trimmed.replace(/[-\s]/g, ""));
    const q = isIsbn ? `isbn:${trimmed.replace(/[-\s]/g, "")}` : trimmed;
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
      q
    )}&maxResults=15`;

    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.items) && data.items.length > 0) {
        return data.items.map((item: any) => {
          const info = item.volumeInfo || {};
          const identifiers: { type?: string; identifier?: string }[] =
            info.industryIdentifiers || [];
          const isbnObj =
            identifiers.find((i) => i.type === "ISBN_13") ||
            identifiers.find((i) => i.type === "ISBN_10") ||
            identifiers[0];

          const rawThumb =
            info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || "";

          return {
            title: info.title || "Untitled Book",
            author: Array.isArray(info.authors)
              ? info.authors.join(", ")
              : "Unknown Author",
            coverImage: cleanCoverUrl(rawThumb),
            description: info.description || "",
            genre:
              Array.isArray(info.categories) && info.categories[0]
                ? info.categories[0]
                : "General",
            isbn: isbnObj?.identifier || "",
            publicationYear: info.publishedDate
              ? String(info.publishedDate).slice(0, 4)
              : "",
            totalPages: Number(info.pageCount) || 0,
          };
        });
      }
    }
  } catch {
    // Fall through to Open Library
  }

  try {
    const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(
      trimmed
    )}&limit=15`;
    const olRes = await fetch(olUrl);
    if (!olRes.ok) return [];

    const olData = await olRes.json();
    const docs: any[] = Array.isArray(olData.docs) ? olData.docs : [];

    return docs.map((docItem: any) => {
      const coverId = docItem.cover_i;
      const isbn =
        Array.isArray(docItem.isbn) && docItem.isbn[0] ? docItem.isbn[0] : "";
      return {
        title: docItem.title || "Untitled Book",
        author: Array.isArray(docItem.author_name)
          ? docItem.author_name.join(", ")
          : "Unknown Author",
        coverImage: coverId
          ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`
          : "",
        description: "",
        genre:
          Array.isArray(docItem.subject) && docItem.subject[0]
            ? docItem.subject[0]
            : "General",
        isbn,
        publicationYear: docItem.first_publish_year
          ? String(docItem.first_publish_year)
          : "",
        totalPages: Number(docItem.number_of_pages_median) || 0,
      };
    });
  } catch {
    return [];
  }
}

// Open Library only. Used by the Add Book screen.
export async function searchBooksOnline(
  query: string
): Promise<ExternalBookResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(
    trimmed
  )}&limit=15`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Search failed (${response.status})`);
  }

  const data = await response.json();
  const docs = Array.isArray(data?.docs) ? data.docs : [];

  return docs.map((item: any, idx: number) => {
    const coverId = item.cover_i;
    const coverImage = coverId
      ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`
      : "";

    const authors = Array.isArray(item.author_name)
      ? item.author_name.join(", ")
      : "Unknown Author";

    const subjects = Array.isArray(item.subject) ? item.subject : [];
    const genre = subjects[0] ? String(subjects[0]).slice(0, 28) : "General";

    const isbns = Array.isArray(item.isbn) ? item.isbn : [];

    return {
      externalId: String(item.key || `ol-${idx}`),
      title: String(item.title || "Untitled"),
      author: authors,
      coverImage,
      description: item.first_sentence?.[0]
        ? String(item.first_sentence[0])
        : "",
      genre,
      isbn: isbns[0] ? String(isbns[0]) : "",
      publicationYear: item.first_publish_year
        ? String(item.first_publish_year)
        : "",
      totalPages: Number(item.number_of_pages_median) || 200,
    };
  });
}
