// DEMO DATA. These schools and books are invented for demonstration.
// They are not real institutions or inventories.
import type { ExchangeState } from "./logic";
import { seedSchools } from "../schools/seed";

export const seedState: ExchangeState = {
  schools: seedSchools.schools,
  books: [
    { id: "B1", qrCode: "KIPA-TB-0001", title: "Mathematics Grade 5", holderSchoolId: "S1", status: "available", grade: "A" },
    { id: "B2", qrCode: "KIPA-TB-0002", title: "Mathematics Grade 5", holderSchoolId: "S1", status: "available", grade: "B" },
    { id: "B3", qrCode: "KIPA-TB-0003", title: "Mathematics Grade 5", holderSchoolId: "S1", status: "in_repair", grade: "C" },
    { id: "B4", qrCode: "KIPA-TB-0004", title: "Mathematics Grade 5", holderSchoolId: "S3", status: "available", grade: "A" },
    { id: "B5", qrCode: "KIPA-TB-0005", title: "English Grade 6", holderSchoolId: "S3", status: "available", grade: "B" },
    { id: "B6", qrCode: "KIPA-TB-0006", title: "English Grade 6", holderSchoolId: "S2", status: "available", grade: "A" },
    { id: "B7", qrCode: "KIPA-TB-0007", title: "Science Grade 7", holderSchoolId: "S2", status: "retired", grade: "D" },
  ],
  events: [
    { id: "E1", type: "register", bookId: "B1", fromSchoolId: null, toSchoolId: "S1", grade: "A", requestId: null, at: "2026-11-01T09:00:00Z" },
    { id: "E2", type: "register", bookId: "B2", fromSchoolId: null, toSchoolId: "S1", grade: "B", requestId: null, at: "2026-11-01T09:01:00Z" },
    { id: "E3", type: "register", bookId: "B3", fromSchoolId: null, toSchoolId: "S1", grade: "C", requestId: null, at: "2026-11-01T09:02:00Z" },
    { id: "E4", type: "register", bookId: "B4", fromSchoolId: null, toSchoolId: "S3", grade: "A", requestId: null, at: "2026-11-01T09:03:00Z" },
    { id: "E5", type: "register", bookId: "B5", fromSchoolId: null, toSchoolId: "S3", grade: "B", requestId: null, at: "2026-11-01T09:04:00Z" },
    { id: "E6", type: "register", bookId: "B6", fromSchoolId: null, toSchoolId: "S2", grade: "A", requestId: null, at: "2026-11-01T09:05:00Z" },
    { id: "E7", type: "register", bookId: "B7", fromSchoolId: null, toSchoolId: "S2", grade: "D", requestId: null, at: "2026-11-01T09:06:00Z" },
  ],
  requests: [
    { id: "R1", schoolId: "S2", title: "Mathematics Grade 5", quantity: 3, fulfilled: 0 },
    { id: "R2", schoolId: "S1", title: "English Grade 6", quantity: 1, fulfilled: 0 },
  ],
};
