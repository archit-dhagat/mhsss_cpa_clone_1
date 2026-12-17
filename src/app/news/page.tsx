import { permanentRedirect } from "next/navigation";

/* News is replaced by Articles. */
export default function NewsRedirect() {
  permanentRedirect("/articles");
}
