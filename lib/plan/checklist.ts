// Blank prompts to fill in on site. The model is a sample layout, so never print its sizes as the visitor's own.
export const basics=["Length","Width","Ceiling height","Door width","Window W × H"];
export const measures:Record<number,string[]>={
  1:["Wall space for bench","Floor area for rug"],
  2:["Longest clear wall for sofa","Window sill height"],
  3:["Base cabinet run","Countertop depth","Sink to nearest corner"],
  4:["Narrowest clear width","Wall panel height"],
  5:["Bed size","Clearance on each side"],
  6:["Tub or shower area","Drain to nearest walls","Vanity width"],
};
export const questions=[
  "Which walls carry load, plumbing or wiring that we should not disturb?",
  "Do any of these changes need a permit or approval from the building?",
  "Which finishes suit daily wear, moisture and cleaning in each room?",
  "Can you supply samples to compare with the color codes in this plan?",
  "What is included in the quote, and what would cost extra?",
  "In what order will the rooms be done, and how long will each be out of use?",
];
export const showerQuestions=[
  "Can the bathroom floor be lowered or sloped for a step-free shower?",
  "How will the shower floor and walls be waterproofed, and where will it drain?",
  "Are the walls strong enough for grab bars and a folding seat, or do they need backing?",
];
