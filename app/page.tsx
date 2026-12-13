"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./home.module.css";

const portrait = "https://oq7qsgluzwxwwu7c.public.blob.vercel-storage.com/1793938261434-IMG_9308.webp";
const number = (n: number) => String(n).padStart(3, "0");
const frameLabel = (url: string, index: number) =>
  /trc-pinterest-19(?:[.-]|$)/i.test(url) ? "Black-and-white portrait" :
  `Frame ${number(index + 1)}`;

export default function Home() {
  const [images, setImages] = useState<string[]>([]);
  const [galleryState, setGalleryState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [song, setSong] = useState("");
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const swipeStart = useRef<number | null>(null);
  const status = active === null ? "" : `${number(active + 1)} / ${number(images.length)}`;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/images", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Gallery unavailable");
        const data: unknown = await res.json();
        if (!Array.isArray(data)) throw new Error("Gallery unavailable");
        setImages([...new Set(data.filter((item): item is string => typeof item === "string"))]);
        setGalleryState("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setGalleryState("error"); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/songs", { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => { if (typeof data.song === "string") setSong(data.song); })
      .catch(() => { if (!controller.signal.aborted) setAudioError(true); });
    return () => controller.abort();
  }, []);

  const isOpen = active !== null;
  useEffect(() => {
    const current = dialog.current;
    if (isOpen && current && !current.open) current.showModal();
  }, [isOpen]);

  function openFrame(index: number, opener: HTMLButtonElement) {
    trigger.current = opener;
    setDeleteMessage("");
    setActive(index);
  }

  function move(delta: number) {
    setDeleteMessage("");
    setActive((index) => index === null ? null : Math.max(0, Math.min(images.length - 1, index + delta)));
  }

  async function toggleSound() {
    const player = audio.current;
    if (!player || !song) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    try {
      setAudioError(false);
      await player.play();
    } catch {
      setAudioError(true);
    }
  }

  async function deleteFrame() {
    if (active === null || deleting) return;
    const url = images[active];
    const password = window.prompt("Enter admin password to delete this image:");
    if (!password || !window.confirm("Permanently delete this photo?")) return;
    setDeleting(true);
    setDeleteMessage("");
    try {
      const res = await fetch("/api/images/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, secretToken: password }),
      });
      if (!res.ok) throw new Error("Couldn’t delete this image.");
      dialog.current?.close();
      setImages((previous) => previous.filter((img) => img !== url));
    } catch {
      setDeleteMessage("Couldn’t delete this image.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main id="top" className={styles.page}>
      <section className={styles.cover} aria-labelledby="cover-title">
        <header className={styles.imprint}><a href="#top" aria-label="trc, top">trc</a></header>

        <div className={styles.portrait}>
          <Image src={portrait} alt="Portrait in a blue shirt beneath palm trees" fill priority
            sizes="(max-width: 450px) 125px, 176px" />
        </div>

        <div className={styles.folio}>
          <a href="#photos">visual diary</a>
          <span aria-hidden="true">(1)</span>
        </div>

        <div className={styles.note}>
          <h1 id="cover-title"><span>name : tommy</span><span>based : chicago</span></h1>
          <blockquote>
            <p>“‘It’s all completely perfect,’ the story will say. ‘It’s just like it is in the pictures.’”</p>
            <cite>Vincenzo Latronico, <i>Perfection</i></cite>
          </blockquote>
        </div>
      </section>

      <section id="photos" className={styles.archive} aria-labelledby="archive-title">
        <div className={styles.archiveHeader}>
          <h2 id="archive-title">photos</h2>
          <span aria-hidden="true">(2)</span>
        </div>
        {galleryState === "loading" && <p className={styles.notice} role="status">Loading photos…</p>}
        {galleryState === "error" && <p className={styles.notice} role="status">Couldn’t load the photos. <button type="button" onClick={() => { setGalleryState("loading"); setAttempt((value) => value + 1); }}>Try again</button></p>}
        {galleryState === "ready" && !images.length && <p className={styles.notice}>No photos yet.</p>}
        <div className={styles.grid}>
          {images.map((src, index) => (
            <button key={src} type="button" className={styles.tile} onClick={(event) => openFrame(index, event.currentTarget)} aria-label={`Open ${frameLabel(src, index)}`}>
              <Image src={src} alt={frameLabel(src, index)} fill sizes="(max-width: 500px) 50vw, (max-width: 900px) 33vw, 290px" />
            </button>
          ))}
        </div>
        <footer className={styles.footer}>
          <a href="#top">back to top</a>
          <div className={styles.sound}>
            <Link href="/ipod">iPod</Link>
            <audio ref={audio} src={song || undefined} preload="none" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setAudioError(true)} />
            <button type="button" onClick={toggleSound} disabled={!song} aria-pressed={playing}>sound {playing ? "on" : "off"}</button>
            {audioError && <span role="status">Audio unavailable</span>}
          </div>
        </footer>
      </section>

      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-label="Photo viewer"
        onClose={() => { setActive(null); trigger.current?.focus(); }}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        {active !== null && images[active] && (
          <div className={styles.viewerContent}>
            <div className={styles.viewerBar}>
              <span aria-live="polite">{status}</span>
              <button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label="Close photo viewer">Close <span aria-hidden="true">×</span></button>
            </div>
            <div className={styles.viewerImage}
              onTouchStart={(event) => { swipeStart.current = event.touches.length === 1 ? event.touches[0].clientX : null; }}
              onTouchCancel={() => { swipeStart.current = null; }}
              onTouchEnd={(event) => {
                const previous = swipeStart.current;
                swipeStart.current = null;
                if (previous === null) return;
                const diff = event.changedTouches[0].clientX - previous;
                if (Math.abs(diff) > 50) move(diff < 0 ? 1 : -1);
              }}>
              <Image src={images[active]} alt={frameLabel(images[active], active)} fill sizes="(max-width: 900px) 95vw, 900px" />
            </div>
            <div className={styles.viewerControls}>
              <button type="button" onClick={() => move(-1)} disabled={deleting || active === 0}>← Previous</button>
              <button type="button" onClick={() => move(1)} disabled={deleting || active === images.length - 1}>Next →</button>
            </div>
            <details className={styles.viewerAdmin}>
              <summary>Admin</summary>
              <button type="button" onClick={deleteFrame} disabled={deleting}>{deleting ? "Deleting…" : "Delete photo"}</button>
              {deleteMessage && <p role="status">{deleteMessage}</p>}
            </details>
          </div>
        )}
      </dialog>
    </main>
  );
}
