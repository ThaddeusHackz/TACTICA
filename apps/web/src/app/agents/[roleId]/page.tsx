import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { agentsRegistry } from "@/lib/pilot";
import { ROOM_CONTRACTS } from "@/lib/room-contracts";
import RoomClient from "./RoomClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return agentsRegistry.agents.map((a) => ({ roleId: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ roleId: string }> }): Promise<Metadata> {
  const { roleId } = await params;
  const contract = ROOM_CONTRACTS[roleId];
  return contract ? { title: `${contract.room} | TACTICA`, description: contract.question } : {};
}

export default async function RoomPage({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  if (!ROOM_CONTRACTS[roleId] || !agentsRegistry.agents.some((a) => a.id === roleId)) notFound();
  return <RoomClient key={roleId} roleId={roleId} />;
}
