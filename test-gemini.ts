import fetch from "node-fetch";

fetch("http://localhost:3000/api/gemini/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    messages: [{ role: "user", text: "What is the size and color of this image?" }],
    imageUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
  })
}).then(r => r.json()).then(console.log).catch(console.error);
