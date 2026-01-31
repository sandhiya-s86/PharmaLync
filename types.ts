
export enum UserRole {
  ADMIN = 'ADMIN',
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
  PHARMACY = 'PHARMACY'
}

export enum VerificationStatus {
  PENDING = 'PENDING_VERIFICATION',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED'
}

export interface User {
  id: string;
  phone: string;
  name: string;
  role: UserRole;
  status: VerificationStatus;
  email?: string;
  trialStartDate?: string;
  caregiverPhone?: string; // Renamed from nomineePhone
  caregiverName?: string;
  caregiverRelationship?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  doctorPhone: string;
  date: string;
  isEmergency: boolean;
  medicines: Array<{
    name: string;
    brand: string;
    dosage: string;
    quantity: number;
    status: 'PENDING' | 'DISPENSED';
  }>;
}

export interface DispenseLog {
  id: string;
  prescriptionId: string;
  patientId: string;
  pharmacyId: string;
  pharmacyName: string;
  doctorId: string;
  medicineName: string;
  brand: string;
  quantity: number;
  timestamp: string;
  isEmergency: boolean;
}

export interface MedicineInfo {
  name: string;
  safetyStatus: string;
  advantages: string[];
  disadvantages: string[];
}
