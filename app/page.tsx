import type { Metadata } from "next";
import { LandingClient } from "./LandingClient";

export const metadata: Metadata = {
  title: "Karaoke en Casa · El karaoke de tu fiesta, sin descargar nada",
  description:
    "Abre tu sesión de karaoke gratis en tu TV o compu. Tus invitados escanean un QR desde su teléfono para pedir canciones de YouTube en vivo.",
};

export default function HomePage() {
  return <LandingClient />;
}
