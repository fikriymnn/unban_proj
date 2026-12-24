import { LABEL_SEMESTER, namaTahunAkademik, type SemesterRingkas } from "@pkim/shared";

export const namaSemester = (s: SemesterRingkas) => `${LABEL_SEMESTER[s.jenis]} ${namaTahunAkademik(s.tahunMulai)}`;
