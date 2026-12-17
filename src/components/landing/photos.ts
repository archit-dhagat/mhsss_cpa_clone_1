import { presidentSlideCaption } from "@/components/brand/site-content";
import type { PhotoSource } from "@/components/ui/photo";
import boyWithPainting from "../../../public/images/mhsss/boy-holding-his-painting.jpg";
import classroomTable from "../../../public/images/mhsss/children-at-classroom-table-with-adults.jpg";
import earlyChildhood from "../../../public/images/mhsss/children-in-costume-early-childhood-event.jpg";
import celebration from "../../../public/images/mhsss/children-in-red-at-celebration.jpg";
import ministerChild from "../../../public/images/mhsss/minister-greeting-child.jpg";
import ministerFamilies from "../../../public/images/mhsss/minister-greeting-families.jpg";
import ministerOutdoors from "../../../public/images/mhsss/minister-with-children-outdoors.jpg";
import officeOfThePresident from "../../../public/images/mhsss/speaker-and-seated-audience-office-of-the-president.jpg";
import staffWalking from "../../../public/images/mhsss/staff-walking-in-blue-polo-shirts.jpg";
import reading from "../../../public/images/mhsss/woman-and-girl-reading-picture-book.jpg";
import seatedTogether from "../../../public/images/mhsss/young-children-seated-together.jpg";

/**
 * Photographs supplied by MHSSS (see public/images/mhsss/README.md).
 * Alt text says only what is visible and never names a person. Focal points
 * keep faces in frame when the image is cropped, and keep corner watermarks
 * out of small crops.
 */
export const PHOTOS = {
  celebration: {
    src: celebration,
    alt: "A smiling boy in a red shirt, a white flower garland and green toy sunglasses, with two girls in red dresses beside him.",
    position: "68% 35%",
  },
  officeOfThePresident: {
    src: officeOfThePresident,
    alt: "A woman speaking into a microphone beside a seated man, facing a seated audience at an Office of the President event.",
    position: "50% 40%",
  },
  boyWithPainting: {
    src: boyWithPainting,
    alt: "A boy holding up his painting of two children under a fruit tree.",
    position: "60% 30%",
  },
  seatedTogether: {
    src: seatedTogether,
    alt: "Young children sitting close together in a row. One girl in a blue denim hat looks towards the camera.",
    position: "70% 35%",
  },
  earlyChildhood: {
    src: earlyChildhood,
    alt: "Young children in orange uniforms and in red, yellow and green costumes posing with three women in front of an Early Childhood Development sign.",
    position: "50% 55%",
  },
  classroomTable: {
    src: classroomTable,
    alt: "Young children sorting letter cards at a classroom table while three adults stand and watch.",
    position: "50% 65%",
  },
  reading: {
    src: reading,
    alt: "A woman in an orange shirt and a young girl in a red gingham dress looking at a picture book together.",
    position: "50% 30%",
  },
  staffWalking: {
    src: staffWalking,
    alt: "Adults in matching blue polo shirts walking together along a wet street, some carrying umbrellas.",
    position: "55% 0%",
  },
} satisfies Record<string, PhotoSource>;

/**
 * "From the Ministry". The first is the lead photograph; all are shown below
 * their natural size because the source files are small.
 */
export const MINISTER_PHOTOS: PhotoSource[] = [
  {
    src: ministerOutdoors,
    alt: "A woman in a white jacket smiling as she stands among seated children and adults outdoors.",
    position: "100% 40%",
  },
  {
    src: ministerFamilies,
    alt: "A woman in a white jacket and pink dress talking with a group of women at a community event. One of them holds a sleeping child.",
    position: "50% 40%",
  },
  {
    src: ministerChild,
    alt: "A woman in a white jacket greeting a child held in another woman's arms, with people gathered around them.",
    position: "50% 30%",
  },
];

/**
 * Landing hero: one static photograph in its own column beside the agency
 * card (never under it). Faces fill the top half of the frame from edge to
 * edge; the focal point keeps the girl in the denim hat (right) in frame
 * when the column is narrow.
 */
export const HERO_PHOTO: PhotoSource = { ...PHOTOS.seatedTogether, position: "72% 30%" };

/** Example slides for the /design gallery's slideshow component. */
export const HERO_SLIDES: PhotoSource[] = [
  { ...MINISTER_PHOTOS[1], position: "55% 30%" },
  { ...PHOTOS.celebration, position: "68% 35%" },
  { ...PHOTOS.officeOfThePresident, position: "50% 40%", caption: presidentSlideCaption() },
  { ...PHOTOS.seatedTogether, position: "75% 50%" },
  { ...PHOTOS.classroomTable, position: "50% 35%" },
  { ...PHOTOS.staffWalking, position: "100% 50%" },
];

/**
 * Media page gallery: every MHSSS photograph supplied so far, each with a
 * one-line description shown under the enlarged photograph.
 * PLACEHOLDER: the captions are lorem ipsum; the CPA will replace each with
 * real context for the photograph (event, place, date). Never name a person
 * here without the CPA's approval.
 */
const LOREM_CAPTION = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.";
export const GALLERY_PHOTOS: PhotoSource[] = [...Object.values(PHOTOS), ...MINISTER_PHOTOS].map((photo) => ({
  ...photo,
  caption: LOREM_CAPTION,
}));
