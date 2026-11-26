import type { RegisterRequest, RegisterResponse } from "@/types/auth.types";

export async function registerUser(
  request: RegisterRequest,
): Promise<RegisterResponse> {
  await new Promise((resolve) => setTimeout(resolve, 700));

  return {
    success: true,
    message: `Employee ${request.username} registered successfully.`,
    employeeId: request.username,
  };
}
