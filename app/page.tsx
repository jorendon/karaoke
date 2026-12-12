import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { LandingClient } from "./LandingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Karaoke en Casa · El karaoke de tu fiesta, sin descargar nada",
  description:
    "Abre tu sesión de karaoke gratis en tu TV o compu. Tus invitados escanean un QR desde su teléfono para pedir canciones de YouTube en vivo.",
};

function publicFileExists(filename: string): boolean {
  try {
    return fs.existsSync(path.join(process.cwd(), "public", filename));
  } catch {
    return false;
  }
}

export default function HomePage() {
  const assets = {
    videoAvailable: publicFileExists("landing-video.mp4"),
    posterAvailable: publicFileExists("landing-poster.jpg"),
    subsEsAvailable: publicFileExists("landing-subs-es.vtt"),
    subsEnAvailable: publicFileExists("landing-subs-en.vtt"),
  };

  return <LandingClient assets={assets} />;
}
