export async function POST(req) {
    try {
      const body = await req.json();
  
      const response = await fetch(
        "http://localhost:11434/api/generate",
        {
          method: "POST",
  
          headers: {
            "Content-Type": "application/json",
          },
  
          body: JSON.stringify({
            model: "llama3",
  
            prompt: body.prompt,
  
            stream: false,
          }),
        }
      );
  
      const data = await response.json();
  
      console.log("OLLAMA:", data);
  
      return Response.json({
        response: data.response,
      });
  
    } catch (err) {
      console.log("ROUTE ERROR:", err);
  
      return Response.json({
        response:
          "AI failed to generate response.",
      });
    }
  }