import type { Metadata } from "next";
import DraftLab from "./DraftLab";
import LabClient from "./LabClient";

export const metadata: Metadata = {
  title: "튜터 시험 | 니혼고 토크",
};

export default function LabPage() {
  return (
    <>
      <LabClient />
      <DraftLab />
    </>
  );
}
