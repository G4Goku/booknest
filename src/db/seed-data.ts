// The demo business that `npm run db:seed` creates. Addresses at example.com are
// reserved for examples, so nobody real can get an email.

export const SLUG = "glow-demo";
export const TIME_ZONE = "Asia/Kolkata";
export const PASSWORD = "demo-password";

export const SERVICES = [
  {
    name: "Haircut",
    description: "Wash, cut and blow dry.",
    durationMinutes: 45,
    bufferMinutes: 15,
    pricePaise: 50_000,
  },
  {
    name: "Beard trim",
    description: "Shape and trim.",
    durationMinutes: 20,
    bufferMinutes: 10,
    pricePaise: 20_000,
  },
  {
    name: "Hair colour",
    description: "Full colour with a patch test.",
    durationMinutes: 120,
    bufferMinutes: 15,
    pricePaise: 250_000,
  },
  {
    name: "Facial",
    description: "Cleanse, mask and massage.",
    durationMinutes: 60,
    bufferMinutes: 15,
    pricePaise: 120_000,
  },
  {
    name: "Manicure",
    description: "Shape, cuticle care and polish.",
    durationMinutes: 40,
    bufferMinutes: 5,
    pricePaise: 60_000,
  },
  {
    name: "Bridal make-up trial",
    description: "Try your look before the day.",
    durationMinutes: 90,
    bufferMinutes: 30,
    pricePaise: 499_950,
  },
];

export const PEOPLE = [
  {
    name: "Priya",
    email: "priya.demo@example.com",
    role: "owner" as const,
    serviceNames: ["Facial", "Bridal make-up trial", "Hair colour"],
  },
  {
    name: "Arjun",
    email: "arjun.demo@example.com",
    role: "staff" as const,
    serviceNames: ["Haircut", "Beard trim", "Hair colour"],
  },
  {
    name: "Meera",
    email: "meera.demo@example.com",
    role: "staff" as const,
    serviceNames: ["Haircut", "Manicure", "Facial"],
  },
];

export const CUSTOMER_NAMES = [
  "Asha Nair",
  "Ravi Kumar",
  "Divya Menon",
  "Karthik Raja",
  "Lakshmi Iyer",
  "Imran Khan",
  "Sneha Reddy",
  "Vikram Singh",
  "Nisha Patel",
  "Joseph Mathew",
  "Kavya Rao",
  "Suresh Babu",
  "Fatima Sheikh",
  "Rahul Verma",
  "Anitha Selvam",
  "Manoj Pillai",
  "Pooja Shah",
  "Ganesh Murthy",
  "Deepa Krishnan",
  "Arun Prakash",
  "Swathi Hegde",
  "Naveen Das",
  "Revathi Mohan",
  "Sanjay Gupta",
  "Ishita Bose",
];
