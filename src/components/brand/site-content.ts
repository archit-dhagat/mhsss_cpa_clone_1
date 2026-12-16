/**
 * Words that only the client can supply. Empty fields render nothing: the
 * portal never invents a name, a quote, or words attributed to a person.
 */
export interface SiteContent {
  minister: { title: string; name: string; message: string };
}

export const SITE_CONTENT: SiteContent = {
  minister: {
    /** Shown as it is. This is the office, not a person's name. */
    title: "Minister of Human Services and Social Security",
    /** The Minister's name as the Ministry wants it written, e.g. with honorific. To be supplied. */
    name: "",
    /** A short approved message from the Minister for the landing page. To be supplied. */
    message: "",
  },
};
