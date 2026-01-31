
import { User, UserRole, VerificationStatus, Prescription, DispenseLog } from './types';

const INITIAL_USERS: User[] = [
  { 
    id: 'admin_1', 
    phone: '1112223334', 
    name: 'System Admin', 
    role: UserRole.ADMIN, 
    status: VerificationStatus.VERIFIED 
  },
  { 
    id: 'patient_1', 
    phone: '9876543210', 
    name: 'John Doe', 
    role: UserRole.PATIENT, 
    status: VerificationStatus.VERIFIED, 
    caregiverPhone: '9000000000',
    caregiverName: 'Mary Doe',
    caregiverRelationship: 'Spouse'
  }
];

class DBStore {
  private users: User[] = [];
  private prescriptions: Prescription[] = [];
  private dispenseLogs: DispenseLog[] = [];

  constructor() {
    const savedUsers = localStorage.getItem('pl_users');
    const savedPrescriptions = localStorage.getItem('pl_prescriptions');
    const savedLogs = localStorage.getItem('pl_logs');

    this.users = savedUsers ? JSON.parse(savedUsers) : INITIAL_USERS;
    this.prescriptions = savedPrescriptions ? JSON.parse(savedPrescriptions) : [];
    this.dispenseLogs = savedLogs ? JSON.parse(savedLogs) : [];
  }

  private save() {
    localStorage.setItem('pl_users', JSON.stringify(this.users));
    localStorage.setItem('pl_prescriptions', JSON.stringify(this.prescriptions));
    localStorage.setItem('pl_logs', JSON.stringify(this.dispenseLogs));
  }

  getUsersByRole(role: UserRole) {
    return this.users.filter(u => u.role === role);
  }

  getUserByPhone(phone: string) {
    return this.users.find(u => u.phone === phone);
  }

  // Redirect caregiver phone to associated patient
  getPatientByPhoneOrCaregiverPhone(phone: string): User | undefined {
    return this.users.find(u => 
      u.role === UserRole.PATIENT && (u.phone === phone || u.caregiverPhone === phone)
    );
  }

  getUserById(id: string) {
    return this.users.find(u => u.id === id);
  }

  registerProfessional(phone: string, name: string, role: UserRole, email: string) {
    if (this.getUserByPhone(phone)) return null;
    const newUser: User = {
      id: `${role.toLowerCase()}_${Date.now()}`,
      phone,
      name,
      role,
      status: VerificationStatus.PENDING,
      email
    };
    this.users.push(newUser);
    this.save();
    return newUser;
  }

  findOrCreatePatient(phone: string): User {
    // First check if this is an existing patient or caregiver number
    let user = this.getPatientByPhoneOrCaregiverPhone(phone);
    if (!user) {
      user = {
        id: `p_${Date.now()}`,
        phone,
        name: `Patient ${phone.slice(-4)}`,
        role: UserRole.PATIENT,
        status: VerificationStatus.VERIFIED,
        caregiverPhone: '9999999999',
        caregiverName: 'Default Caregiver',
        caregiverRelationship: 'Family'
      };
      this.users.push(user);
      this.save();
    }
    return user;
  }

  updatePatientCaregiver(patientId: string, name: string, phone: string, relationship: string) {
    const user = this.users.find(u => u.id === patientId && u.role === UserRole.PATIENT);
    if (user) {
      user.caregiverName = name;
      user.caregiverPhone = phone;
      user.caregiverRelationship = relationship;
      this.save();
    }
  }

  verifyUser(userId: string, status: VerificationStatus) {
    const user = this.users.find(u => u.id === userId);
    if (user) {
      user.status = status;
      if (status === VerificationStatus.VERIFIED) {
        user.trialStartDate = new Date().toISOString();
      }
      this.save();
    }
  }

  addPrescription(prescription: Prescription) {
    this.prescriptions.unshift(prescription);
    this.save();
  }

  getPatientPrescriptions(patientId: string) {
    return this.prescriptions.filter(p => p.patientId === patientId);
  }

  getPrescriptionById(id: string) {
    return this.prescriptions.find(p => p.id === id);
  }

  dispenseMedicine(log: DispenseLog) {
    const exists = this.dispenseLogs.find(l => l.prescriptionId === log.prescriptionId && l.medicineName === log.medicineName);
    if (exists) return;

    this.dispenseLogs.unshift(log);
    const pres = this.prescriptions.find(p => p.id === log.prescriptionId);
    if (pres) {
      const med = pres.medicines.find(m => m.name === log.medicineName);
      if (med) {
        med.status = 'DISPENSED';
      }
    }
    this.save();
  }

  getDispenseLogsByPatient(patientId: string) {
    return this.dispenseLogs.filter(l => l.patientId === patientId);
  }

  getDispenseLogsByPrescription(prescriptionId: string) {
    return this.dispenseLogs.filter(l => l.prescriptionId === prescriptionId);
  }
}

export const db = new DBStore();
