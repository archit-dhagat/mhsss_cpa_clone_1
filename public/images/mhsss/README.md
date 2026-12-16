# MHSSS photographs

Copies of photographs supplied for the portal. The originals live outside this
repository in `mhsss_photos/` and are never edited; cropping is done in CSS
(`object-fit: cover` with a focal point set in `src/components/landing/photos.ts`).

| File                                          | Source file            | Pixels      | Where it appears                                              |
| --------------------------------------------- | ---------------------- | ----------- | ------------------------------------------------------------- |
| `children-in-red-at-celebration.jpg`          | `1.jpeg`               | 1280 x 854  | Landing hero slideshow, slide 1                               |
| `young-children-seated-together.jpg`          | `2.jpeg`               | 1024 x 683  | Landing hero slideshow, slide 2; sign-in and create-account side panel |
| `boy-holding-his-painting.jpg`                | `6.jpg`                | 1278 x 1200 | Landing hero slideshow, slide 3                               |
| `staff-walking-in-blue-polo-shirts.jpg`       | `10.jpg`               | 1600 x 1067 | Landing hero slideshow, slide 4; "Sign in": CPA staff         |
| `children-seated-at-gathering.jpg`            | `4.jpg`                | 547 x 365   | Landing, "Sign in": Public                                    |
| `children-at-classroom-table-with-adults.jpg` | `5.jpg`                | 547 x 365   | Landing, "Sign in": Providers                                 |
| `woman-and-girl-reading-picture-book.jpg`     | `images.jpg`           | 640 x 479   | Landing, "Sign in": Parents                                   |
| `minister-greeting-families.jpg`              | `minister_image.jpg`   | 678 x 453   | Landing, "From the Ministry"                                  |
| `minister-greeting-child.jpg`                 | `minister_image_2.jpg` | 547 x 365   | Landing, "From the Ministry"                                  |

Only the four large files are in the slideshow. The small files (547 to 678
pixels wide) are shown as thumbnails of about 300 to 380 pixels, below their
natural size, so they stay sharp.

## To be supplied by the Ministry

The "From the Ministry" section shows the office title only. The Minister's
name and a short approved message are read from
`src/components/brand/site-content.ts` (`minister.name`, `minister.message`).
Both are empty and render nothing until the Ministry supplies them. Nothing in
this repository invents a name, a quote, or words attributed to a person.

## Not used

| Source file | Reason                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `3.jpg`     | Low resolution (881 x 348) and shows other organisations' logos on a banner.                     |
| `7.jpg`     | Busy meeting-room scene with cropped foreground figures; not about childcare.                    |
| `8.jpg`     | An eye test. Good photograph, but it would suggest a health service this portal does not offer.  |
| `9.jpg`     | A march with campaign T-shirts and another organisation's logo; a child-protection campaign.     |
| `11.jpg`    | Everyone wears a face mask, which dates it. Could replace a "From the Ministry" photo if wanted. |

## Rules for adding photographs

- Alt text describes what is visible. Do not name people, places, centres or events.
- Photographs of children belong next to positive, everyday wording (finding
  care, learning, family). Do not place them beside enforcement, complaint or
  child-protection wording.
- Use `next/image` through the `Photo` or `Slideshow` component with an explicit
  `sizes` value. Only the first slideshow photograph loads with priority.
- Keep text off photographs.
