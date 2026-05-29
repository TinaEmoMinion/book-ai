"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import { useRouter } from "next/navigation";

export default function BookPage({ params }) {
  const { id } = use(params);
  const router = useRouter();

  const [book, setBook] = useState(null);

  const [aiData, setAiData] = useState({
    genre: "",
    summary: "",
    characters: "",
    conflict: "",
  });

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  // =========================
  // LOAD BOOK
  // =========================

  useEffect(() => {
    loadBook();
  }, [id]);

  const loadBook = async () => {
    try {
      setLoading(true);

      const res = await fetch(
        `https://openlibrary.org/works/${id}.json`
      );

      const data = await res.json();

      // AUTHORS
      let authors = "Unknown author";

      if (data.authors?.length) {
        const names = await Promise.all(
          data.authors.map(async (a) => {
            try {
              const r = await fetch(
                `https://openlibrary.org${a.author.key}.json`
              );
              const ad = await r.json();
              return ad.name;
            } catch {
              return null;
            }
          })
        );

        authors = names.filter(Boolean).join(", ");
      }

      // COVER
      const cover = data.covers?.[0]
        ? `https://covers.openlibrary.org/b/id/${data.covers[0]}-L.jpg`
        : "https://dummyimage.com/400x600/2D3939/CFD8DF&text=No+Cover";

      setBook({
        title: data.title,
        authors,
        cover,
      });

      generateAI(data.title, authors);
      loadSmartRecommendations(data.title, authors, id);

    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // AI
  // =========================

  const generateAI = async (title, author) => {
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `
Return ONLY JSON.

Book: ${title}
Author: ${author}

{
  "genre": "",
  "summary": "",
  "characters": [],
  "conflict": ""
}
          `,
        }),
      });

      const data = await res.json();

      const match = (data.response || "").match(/\{[\s\S]*\}/);
      if (!match) throw new Error();

      const parsed = JSON.parse(match[0]);

      setAiData({
        genre: parsed.genre || "Unknown",
        summary: parsed.summary || "No summary",
        characters: Array.isArray(parsed.characters)
          ? parsed.characters.join(", ")
          : "Unknown",
        conflict: parsed.conflict || "Unknown",
      });

    } catch {
      setAiData({
        genre: "Unknown",
        summary: "AI failed",
        characters: "Unknown",
        conflict: "Unknown",
      });
    }
  };

  // =========================
  // SMART RECOMMENDATIONS
  // =========================

  const loadSmartRecommendations = async (title, author, currentId) => {
    try {
      const aiRes = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `
Give 5 search queries for similar books.

Book: ${title}
Author: ${author}

Return ONLY JSON:
{
  "queries": ["", "", "", "", ""]
}
          `,
        }),
      });

      const aiData = await aiRes.json();
      const match = (aiData.response || "").match(/\{[\s\S]*\}/);

      let queries = [];

      try {
        queries = JSON.parse(match[0]).queries || [];
      } catch {
        queries = [`${title}`, `${author}`];
      }

      const results = await Promise.all(
        queries.slice(0, 3).map(async (q) => {
          const res = await fetch(
            `https://openlibrary.org/search.json?q=${q}`
          );
          const data = await res.json();
          return data.docs || [];
        })
      );

      let flat = results.flat();

      const seen = new Set();

      const cleaned = flat
        .filter((b) => {
          if (!b.cover_i || !b.key) return false;
          if (b.key.includes(currentId)) return false;
          if (seen.has(b.key)) return false;
          seen.add(b.key);
          return true;
        })
        .slice(0, 8);

      setRecommendations(cleaned);

    } catch (err) {
      console.log(err);
    }
  };

  // =========================
  // LOADING
  // =========================

  if (loading || !book) {
    return <div className="page">Loading...</div>;
  }

  // =========================
  // UI
  // =========================

  return (
    <div className="page">

      <button className="backBtn" onClick={() => router.back()}>
        ← Back
      </button>

      <div className="bookCard">

        {/* HEADER */}
        <div className="bookLayout">

          <img
            className="bookCoverLarge"
            src={book.cover}
            alt={book.title}
          />

          <div className="bookInfo">
            <h1 className="bookPageTitle">{book.title}</h1>
            <p className="bookPageAuthor">{book.authors}</p>
          </div>

        </div>

        {/* AI */}
        <div className="aiSection">

          <h2 className="aiTitle">AI Analysis</h2>

          <div className="infoBlock">
            <span className="infoLabel">Genre:</span>
            <span className="infoText">{aiData.genre}</span>
          </div>

          <div className="infoBlock">
            <span className="infoLabel">Summary:</span>
            <span className="infoText">{aiData.summary}</span>
          </div>

          <div className="infoBlock">
            <span className="infoLabel">Characters:</span>
            <span className="infoText">{aiData.characters}</span>
          </div>

          <div className="infoBlock">
            <span className="infoLabel">Conflict:</span>
            <span className="infoText">{aiData.conflict}</span>
          </div>

        </div>

        {/* RECOMMENDATIONS */}
        <div className="recSection">

          <h2 className="aiTitle">Similar books</h2>

          <div className="recGrid">

            {recommendations.map((b, i) => (
              <div
                key={i}
                className="recCard"
                onClick={() =>
                  router.push(
                    `/book/${b.key.replace("/works/", "")}`
                  )
                }
              >

                <img
                  className="recCover"
                  src={`https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg`}
                />

                <div className="recTitle">{b.title}</div>

                <div className="recAuthor">
                  {b.author_name?.[0]}
                </div>

              </div>
            ))}

          </div>

        </div>

      </div>
    </div>
  );
}