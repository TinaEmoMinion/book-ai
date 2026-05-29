"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState([]);
  const router = useRouter();

  // загрузка последнего поиска
  useEffect(() => {
    const saved = localStorage.getItem("lastSearch");
    if (saved) {
      setQuery(saved);
      searchBooks(saved);
    }
  }, []);

  const searchBooks = async (searchQuery = query) => {
    if (!searchQuery) return;

    localStorage.setItem("lastSearch", searchQuery);

    try {
      const res = await fetch(
        `https://openlibrary.org/search.json?q=${searchQuery}`
      );

      const data = await res.json();
      setBooks(data.docs || []);
    } catch (err) {
      console.log("ERROR:", err);
    }
  };

  return (
    <div className="container">

      {/* TITLE */}
      <h1 className="title">📚 Book Explorer</h1>

      {/* DESCRIPTION */}
      <p className="subtitle">
        Discover books, read summaries, and explore new stories.
        Click on any book to view full details.
      </p>

      {/* SEARCH */}
      <div className="searchBox">
        <input
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search books (e.g. Harry Potter)"
          onKeyDown={(e) => {
            if (e.key === "Enter") searchBooks();
          }}
        />

        <button className="button" onClick={() => searchBooks()}>
          Search
        </button>
      </div>

      {/* RESULTS */}
      <div className="grid">
        {books.map((book, index) => (
          <div
            key={index}
            className="card"
            onClick={() =>
              router.push(`/book/${book.key?.split("/").pop()}`)
            }
          >

            {/* COVER */}
            <img
              className="cover"
              src={
                book.cover_i
                  ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg`
                  : "https://dummyimage.com/200x300/2D3939/CFD8DF&text=No+Cover"
              }
              alt={book.title}
            />

            {/* TITLE */}
            <div className="bookTitle">
              {book.title}
            </div>

            {/* AUTHOR */}
            <div className="author">
              {book.author_name?.join(", ") || "Unknown author"}
            </div>

            {/* SHORT SUMMARY */}
            <div className="summary">
              {book.first_sentence?.[0] ||
                "Click to open full book details"}
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}