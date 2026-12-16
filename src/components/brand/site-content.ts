/**
 * Words that only the client can supply. Empty fields render nothing: the
 * portal never invents a name, a quote, or words attributed to a person.
 */
export interface SiteContent {
  minister: {
    /** Shown as it is. This is the office, not a person's name. */
    title: string;
    /** The Minister's name as the Ministry wants it written, e.g. with honorific. */
    name: string;
    /** A short approved message from the Minister for the landing page. */
    message: string;
  };
  president: {
    /** The President's name as the Office of the President wants it written. */
    name: string;
    /** Caption for the slideshow photograph taken at the Office of the President event. */
    caption: string;
  };
}

export const SITE_CONTENT: SiteContent = {
  minister: {
    title: "Minister of Human Services and Social Security",
    name: "", // to be supplied by the Ministry
    message: "", // to be supplied by the Ministry
  },
  president: {
    name: "", // to be supplied
    caption: "", // to be supplied
  },
};

/** Caption for the Office of the President slide: the approved caption, else the name, else nothing. */
export function presidentSlideCaption(content: SiteContent = SITE_CONTENT): string {
  return content.president.caption.trim() || content.president.name.trim();
}
