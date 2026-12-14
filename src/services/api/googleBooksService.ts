// Book search used by the Add Book screen.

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
