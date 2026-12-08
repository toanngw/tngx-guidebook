import type { NoteType } from "./note-types";

type NoteBlock =
  | { kind: "heading" | "paragraph" | "quote"; text: string; lang?: "vi" }
  | { kind: "list"; items: string[] };

export type PreviewNote = {
  id: string;
  stopId: string;
  title: string;
  type: NoteType;
  excerpt: string;
  updated: string;
  body: NoteBlock[];
};

export type PreviewStop = {
  id: string;
  title: string;
  description: string;
};

export type PreviewTour = {
  id: string;
  title: string;
  duration: string;
  description: string;
  cover?: { file: string; alt: string; position?: string };
  stopIds: readonly string[];
};

// Synthetic examples for local UI review. The itineraries and operations are illustrative.
export const tours: readonly PreviewTour[] = [
  {
    id: "mekong-full-day",
    title: "Mekong Full Day",
    duration: "8 hours",
    description:
      "Follow the waterways of Bến Tre from coconut groves and village workshops to a shaded lunch and an afternoon on the river.",
    cover: {
      file: "full-day.webp",
      alt: "A narrow Mekong Delta canal framed by nipa palms",
    },
    stopIds: [
      "local-village",
      "coconut-workshop",
      "ba-danh-homestay",
      "sailboat-experience",
    ],
  },
  {
    id: "mekong-half-day",
    title: "Mekong Half Day",
    duration: "4 hours",
    description:
      "A short introduction to village life, coconut craft, and the palms that grow along the tidal creeks.",
    cover: {
      file: "half-day.webp",
      alt: "A shaded path through a coconut grove in Bến Tre",
    },
    stopIds: ["local-village", "coconut-workshop", "tidal-creek"],
  },
  {
    id: "cycling-tour",
    title: "Cycling Tour",
    duration: "5 hours",
    description:
      "Take the smaller lanes through orchards and canal crossings, with time to pause under the palms.",
    cover: {
      file: "cycling.webp",
      alt: "Bicycles beside a village lane lined with tropical plants",
    },
    stopIds: ["local-village", "tidal-creek", "orchard-rest-stop"],
  },
];

export const stops: readonly PreviewStop[] = [
  {
    id: "local-village",
    title: "Local Village",
    description:
      "Walk a shaded village lane and introduce guests to house gardens, coconut farming, and family traditions.",
  },
  {
    id: "coconut-workshop",
    title: "Coconut Workshop",
    description:
      "Follow the coconut from husk to sweet at a small workshop and introduce the craft behind the tasting.",
  },
  {
    id: "ba-danh-homestay",
    title: "Ba Danh Homestay",
    description:
      "Pause for lunch in a garden setting and allow time for guests to settle in before returning to the river.",
  },
  {
    id: "sailboat-experience",
    title: "Sailboat Experience",
    description:
      "Meet the crew at the landing and look at how fishing and tidal conditions shape life on the water.",
  },
  {
    id: "tidal-creek",
    title: "Tidal Creek",
    description:
      "Look for nipa palms and read the waterline along a quiet creek on the way back to the main river.",
  },
  {
    id: "orchard-rest-stop",
    title: "Orchard Rest Stop",
    description:
      "An optional pause in the shade before the final stretch of the cycling route.",
  },
];

export const notes: readonly PreviewNote[] = [
  {
    id: "local-gardens-and-coconut-farming",
    stopId: "local-village",
    title: "Local gardens and coconut farming",
    type: "guide_script",
    updated: "2026-11-28",
    excerpt:
      "How a garden in Bến Tre fits around the coconut palm, from the canal edge to the family kitchen.",
    body: [
      {
        kind: "paragraph",
        text: "Begin where the lane opens onto the garden. Ask guests to look up at the coconut canopy, then down at the smaller plants underneath. From one spot they can see how a household makes use of the space between tall palms, narrow paths, and the water.",
      },
      { kind: "heading", text: "Read the garden in layers" },
      {
        kind: "paragraph",
        text: "Coconut palms make up the upper layer. Lower down, a garden might hold bananas, herbs near the kitchen, or fruit trees where the light reaches. Along the canal edge, the high-water line is often easier to see on a post than on the water itself. Use the garden in front of you as the example, and let the host describe what grows well there.",
      },
      {
        kind: "quote",
        lang: "vi",
        text: "Ở Bến Tre, cây dừa hiện diện từ mé vườn đến gian bếp. Mời khách quan sát tán dừa, mương nước và những cây thấp mọc bên dưới.",
      },
      { kind: "heading", text: "What to point out on the walk" },
      {
        kind: "list",
        items: [
          "Compare an intact coconut with a husk, if the host has one on hand.",
          "Point out the shade at ground level and where the kitchen herbs get their light.",
          "Ask the host which part of the garden changes most between the wet and dry seasons.",
        ],
      },
      {
        kind: "paragraph",
        text: "Leave a little time for a question before moving on. Keep the group on the lane unless the host invites everyone into the garden.",
      },
    ],
  },
  {
    id: "family-burial-traditions",
    stopId: "local-village",
    title: "Family burial traditions",
    type: "cultural_knowledge",
    updated: "2026-11-22",
    excerpt:
      "A respectful way to talk about family graves and remembrance along village paths.",
    body: [
      {
        kind: "paragraph",
        text: "Some guests may notice family graves near homes or gardens. Explain that remembrance practices vary among households and across the Delta. Offer a little context if asked, then follow the host’s lead.",
      },
      { kind: "heading", text: "A respectful pause" },
      {
        kind: "paragraph",
        text: "Keep the group on the public path and ask permission before photographing a family space. An invitation to walk through a garden may cover only the path the host has shown you.",
      },
    ],
  },
  {
    id: "traditional-coconut-candy",
    stopId: "coconut-workshop",
    title: "Traditional coconut candy",
    type: "guide_script",
    updated: "2026-11-26",
    excerpt:
      "Introduce the stages of a workshop demonstration, from pressed coconut milk to individually wrapped sweets.",
    body: [
      {
        kind: "paragraph",
        text: "Let guests see the coconut milk and the finished candy before describing the steps in between. Ask the maker to explain how they judge when the mixture is ready to cool.",
      },
      { kind: "heading", text: "Before tasting" },
      {
        kind: "paragraph",
        text: "Check ingredients with the maker when guests ask about allergens. Give the person demonstrating the process space around the work surface.",
      },
    ],
  },
  {
    id: "lunch-preparation",
    stopId: "ba-danh-homestay",
    title: "Lunch preparation at the homestay",
    type: "operation",
    updated: "2026-11-25",
    excerpt:
      "An illustrative arrival checklist for a garden lunch and the transfer back to the river.",
    body: [
      {
        kind: "paragraph",
        text: "Confirm the group's arrival window and any dietary needs with the host. When the group arrives, point out the seating and give everyone a chance to wash their hands.",
      },
      {
        kind: "list",
        items: [
          "Confirm any dietary questions directly with the host.",
          "Allow extra time for the return to the landing after rain.",
          "Agree on a clear gathering point before the group disperses.",
        ],
      },
    ],
  },
  {
    id: "traditional-fishing-methods",
    stopId: "sailboat-experience",
    title: "Traditional fishing methods",
    type: "cultural_knowledge",
    updated: "2026-11-24",
    excerpt:
      "Use nets or traps visible along the banks to open a conversation about fishing and the tide.",
    body: [
      {
        kind: "paragraph",
        text: "If fishing gear is visible, give guests time to observe its shape and placement. Ask a local crew member whether the gear is in use and what they can tell you about it.",
      },
      { kind: "heading", text: "Watch from the boat" },
      {
        kind: "paragraph",
        text: "Point out how the water level changes where a net sits. Use what guests can see and what the crew can confirm.",
      },
    ],
  },
  {
    id: "boat-preparation",
    stopId: "sailboat-experience",
    title: "Boat preparation at the landing",
    type: "operation",
    updated: "2026-11-23",
    excerpt: "A sample briefing structure for the handover from guide to crew.",
    body: [
      {
        kind: "paragraph",
        text: "Check with the crew where they want the group to wait. Allow the crew to lead boarding and give their briefing, then confirm everyone understands before departure.",
      },
    ],
  },
  {
    id: "nipa-palm-trees",
    stopId: "tidal-creek",
    title: "Nipa palm trees · Dừa nước ven rạch ở Bến Tre",
    type: "cultural_knowledge",
    updated: "2026-11-27",
    excerpt:
      "Look for arching fronds and rounded fruit clusters where the banks meet tidal water.",
    body: [
      {
        kind: "paragraph",
        text: "From a safe spot beside the creek, look for arching fronds close to the bank. Compare the leaves with the taller coconut palms inland and ask guests which features help them tell the two apart.",
      },
      {
        kind: "paragraph",
        lang: "vi",
        text: "Dọc bờ rạch, tàu lá dừa nước xòe thấp trên mặt nước. Khi thủy triều xuống, có thể nhìn rõ phần bờ bùn phía dưới.",
      },
    ],
  },
  {
    id: "saltwater-intrusion",
    stopId: "tidal-creek",
    title: "Saltwater intrusion",
    type: "guest_qa",
    updated: "2026-11-21",
    excerpt:
      "A short field explanation of how seasonal river flow and tides shape salinity.",
    body: [
      {
        kind: "paragraph",
        text: "Explain that tidal water can bring salt farther inland, particularly when river flows are low. The conditions vary by season and location, so ask local hosts what they have observed before talking about this particular creek.",
      },
    ],
  },
];
