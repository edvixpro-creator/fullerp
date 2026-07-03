export interface StaffFullFormData {
  // Basic
  employeeName: string;
  employeeId: string;
  role: string;
  status: string;
  email: string;
  // Personal
  cnicNumber: string;
  cnicExpiry: string;
  fatherName: string;
  motherName: string;
  maritalStatus: string;
  nationality: string;
  birthPlace: string;
  religion: string;
  gender: string;
  bloodGroup: string;
  qualification: string;
  dateOfBirth: string;
  writingHand: string;
  salary: string;
  caste: string;
  disability: string;
  tags: string;
  // Contact
  landlinePhone: string;
  mobileNumber: string;
  whatsappNumber: string;
  currentAddress: string;
  permanentAddress: string;
  postalCode: string;
  // Emergency
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactMobile: string;
  emergencyContactRelation: string;
  emergencyContactAddress: string;
  // Professional
  joiningDate: string;
  employmentType: string;
  department: string;
  designation: string;
  paymentMethod: string;
  bankName: string;
  bankBranch: string;
  bankAccountNumber: string;
  socialSecurityNo: string;
  eobiNo: string;
  taxNumber: string;
  activeTaxPayer: string;
}

export const EMPTY_STAFF_FORM: StaffFullFormData = {
  employeeName: "", employeeId: "", role: "teacher", status: "active", email: "",
  cnicNumber: "", cnicExpiry: "", fatherName: "", motherName: "",
  maritalStatus: "none", nationality: "Pakistan", birthPlace: "", religion: "Islam",
  gender: "Male", bloodGroup: "none", qualification: "", dateOfBirth: "", writingHand: "none",
  salary: "", caste: "", disability: "", tags: "",
  landlinePhone: "", mobileNumber: "", whatsappNumber: "", currentAddress: "",
  permanentAddress: "", postalCode: "",
  emergencyContactName: "", emergencyContactPhone: "", emergencyContactMobile: "",
  emergencyContactRelation: "none", emergencyContactAddress: "",
  joiningDate: new Date().toISOString().slice(0, 10),
  employmentType: "none", department: "none", designation: "none",
  paymentMethod: "none", bankName: "", bankBranch: "", bankAccountNumber: "",
  socialSecurityNo: "", eobiNo: "", taxNumber: "", activeTaxPayer: "none",
};
