export interface RegisterRequest {
  username: string;
  gender: string;
  nameWithInitials: string;
  representedName: string;
  callingName: string;
  profilePhoto: string;
  dateOfBirth: string;
  nic: string;
  permanentAddress: string;
  distanceToWork: string;
  signatureImage: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  employeeId?: string;
}
