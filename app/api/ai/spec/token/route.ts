import { mintOwnedRunToken } from "@/lib/task-run-token";

export async function POST(request: Request) {
  return mintOwnedRunToken(request, "1h");
}
