
import fs from 'fs';
import path from 'path';
import Parser from 'rss-parser';
import fetch from 'node-fetch';

const API_KEY = process.env.GEMINI_API_KEY;
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent";

async function getGoogleNewsTech() {
  const parser = new Parser();
  const feed = await parser.parseURL('https://news.google.com/rss/search?q=inteligencia+artificial+OR+tecnologia+OR+innovacion+when:7d&hl=es-419&gl=LATAM&ceid=LATAM:es-419');
  return feed.items.slice(0, 5).map(item => ({
    title: item.title,
    link: item.link,
    contentSnippet: item.contentSnippet
  }));
}

async function generateNewsFromTrends(trends) {
  const context = trends.map(t => `Título: ${t.title}\nResumen: ${t.contentSnippet}`).join("\n\n");
  const prompt = `Con base en las siguientes noticias recientes de tecnología e innovación en Latinoamérica, redacta un artículo único en español, sin copiar textos, con un título atractivo y un cuerpo de 3 a 5 párrafos enfocado especialmente en inteligencia artificial. Añade un enfoque interesante para el lector latinoamericano.

${context}`;

  const response = await fetch(`${API_URL}?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }]
    })
  });

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || "No se generó contenido.";
}

async function saveNewsToFile(content) {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0];
  const fileName = `${dateStr}-noticia.md`;
  const filePath = path.join('content', fileName);

  const mdContent = `---
title: "Noticia del ${dateStr}"
date: ${dateStr}
---

${content}`;

  fs.writeFileSync(filePath, mdContent, 'utf-8');
  console.log(`Noticia guardada en ${filePath}`);
}

async function main() {
  try {
    const trends = await getGoogleNewsTech();
    const article = await generateNewsFromTrends(trends);
    await saveNewsToFile(article);
  } catch (error) {
    console.error("Error generando la noticia:", error);
  }
}

main();
