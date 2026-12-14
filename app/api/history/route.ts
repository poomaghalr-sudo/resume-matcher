import { getSql } from "../../../lib/db";
import { handleDelete, handleList } from "../../../lib/historyApi";

export async function GET(request: Request) {
  return handleList(request.headers.get("x-client-id"), await getSql());
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  return handleDelete(request.headers.get("x-client-id"), id, await getSql());
}