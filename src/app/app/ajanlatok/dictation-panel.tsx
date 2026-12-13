"use client";

export type SuggestedItem = {
  name: string;
  unit: string;
  quantity: number;
  materialUnitPrice: number;
  laborUnitPrice: number;
  catalogItemId: string | null;
};

// Implemented in task 3.1
export function DictationPanel(_props: { onAccept: (items: SuggestedItem[]) => void }) {
  void _props;
  return null;
}
