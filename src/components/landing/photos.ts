import type { PhotoSource } from "@/components/ui/photo";
import boyWithPainting from "../../../public/images/mhsss/boy-holding-his-painting.jpg";
import classroomTable from "../../../public/images/mhsss/children-at-classroom-table-with-adults.jpg";
import celebration from "../../../public/images/mhsss/children-in-red-at-celebration.jpg";
import gathering from "../../../public/images/mhsss/children-seated-at-gathering.jpg";
import staffWalking from "../../../public/images/mhsss/staff-walking-in-blue-polo-shirts.jpg";
import reading from "../../../public/images/mhsss/woman-and-girl-reading-picture-book.jpg";
import seatedTogether from "../../../public/images/mhsss/young-children-seated-together.jpg";

/**
 * Photographs supplied by MHSSS (see public/images/mhsss/README.md).
 * Alt text says only what is visible. Focal points keep faces in frame when
 * the image is cropped, and keep corner watermarks out of small crops.
 */
export const PHOTOS = {
  celebration: {
    src: celebration,
    alt: "A smiling boy in a red shirt, a white flower garland and green toy sunglasses, with two girls in red dresses beside him.",
    position: "68% 35%",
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
  gathering: {
    src: gathering,
    alt: "Children seated at a gathering. A girl with orange ribbons in her hair drinks from a juice box.",
    position: "45% 0%",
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

/** Photographs of the Minister at public events. Shown small, in their own section. */
import ministerChild from "../../../public/images/mhsss/minister-greeting-child.jpg";
import ministerFamilies from "../../../public/images/mhsss/minister-greeting-families.jpg";

export const MINISTER_PHOTOS: PhotoSource[] = [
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

/** Hero slideshow: only the large photographs, cropped for a 4:3 frame. */
export const HERO_SLIDES: PhotoSource[] = [
  { ...PHOTOS.celebration, position: "68% 35%" },
  { ...PHOTOS.seatedTogether, position: "75% 50%" },
  { ...PHOTOS.boyWithPainting, position: "50% 20%" },
  { ...PHOTOS.staffWalking, position: "100% 50%" },
];
