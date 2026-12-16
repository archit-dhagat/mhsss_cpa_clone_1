# MHSSS photographs

Copies of photographs supplied for the portal. The originals live outside this
repository in `mhsss_photos/` and are never edited; cropping is done in CSS
(`object-fit: cover` with a focal point set in `src/components/landing/photos.ts`).

| File                                          | Source file            | Pixels      | Where it appears                                              |
| --------------------------------------------- | ---------------------- | ----------- | ------------------------------------------------------------- |
| `children-in-red-at-celebration.jpg`          | `1.jpeg`               | 1280 x 854  | Landing hero slideshow, slide 1                               |
| `speaker-and-seated-audience-office-of-the-president.jpg` | `president_and_minister_1.jpg` | 678 x 453 | Landing hero slideshow, slide 2          |
| `young-children-seated-together.jpg`          | `2.jpeg`               | 1024 x 683  | Landing hero slideshow, slide 3; sign-in and create-account side panel |
| `boy-holding-his-painting.jpg`                | `6.jpg`                | 1278 x 1200 | Landing hero slideshow, slide 4                               |
| `staff-walking-in-blue-polo-shirts.jpg`       | `10.jpg`               | 1600 x 1067 | Landing hero slideshow, slide 5; "Sign in": CPA staff         |
| `children-in-costume-early-childhood-event.jpg` | `12.jpg`             | 713 x 430   | Landing, "Sign in": Public                                    |
| `children-at-classroom-table-with-adults.jpg` | `5.jpg`                | 547 x 365   | Landing, "Sign in": Providers                                 |
| `woman-and-girl-reading-picture-book.jpg`     | `images.jpg`           | 640 x 479   | Landing, "Sign in": Parents                                   |
| `minister-with-children-outdoors.jpg`         | `minister_image_3.jpg` | 679 x 451   | Landing, "From the Ministry", lead photograph                 |
| `minister-greeting-families.jpg`              | `minister_image.jpg`   | 678 x 453   | Landing, "From the Ministry"                                  |
| `minister-greeting-child.jpg`                 | `minister_image_2.jpg` | 547 x 365   | Landing, "From the Ministry"                                  |

The slideshow sits in a contained frame, about 620 pixels wide at most, not
full-bleed. That keeps the 678-pixel Office of the President photograph at or
below its natural size on a standard display, and every slide looks the same.
The other small files (547 to 713 pixels wide) are shown as thumbnails of
about 250 to 500 pixels, below their natural size, so they stay sharp.

## To be supplied by the Ministry

All of these live in `src/components/brand/site-content.ts`. Each is empty and
renders nothing until it is supplied. Nothing in this repository invents a
name, a quote, or words attributed to a person.

- `minister.name`: the Minister's name as the Ministry wants it written.
- `minister.message`: a short approved message for "From the Ministry", which
  otherwise shows the office title only.
- `president.name` and `president.caption`: shown under the Office of the
  President slide. The caption is used if present, otherwise the name.

## Not used

| Source file | Reason                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `3.jpg`     | Low resolution (881 x 348) and shows other organisations' logos on a banner.                     |
| `4.jpg`     | Small (547 x 365) and less clear than `12.jpg`, which replaced it on the Public card.            |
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
- Keep text off photographs. A slideshow caption sits below the frame.
