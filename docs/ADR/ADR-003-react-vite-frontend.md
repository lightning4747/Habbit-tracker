# ADR-003: React Single-Page Application with Vite

## Status
Accepted

## Context
The user interface requires a responsive, fast web application for habit tracking, streak viewing, and contribution heatmap visualization. The web application operates entirely behind user authentication and does not require server-side rendering (SSR) or search engine optimization (SEO).

## Decision
Build the frontend as a static React Single-Page Application (SPA) using Vite as the build tool and bundler, styled with Tailwind CSS and shadcn/ui primitives.

## Consequences
* **Positives**: Rapid development feedback loop with Vite HMR, simple static file deployment via Nginx, lightweight architecture without SSR complexity or Next.js server overhead.
* **Trade-offs**: All routing and initial UI rendering occurs on the client; initial bundle load must be kept small.
