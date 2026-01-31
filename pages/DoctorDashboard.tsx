
import React, { useState } from 'react';
import { Layout } from '../components/Layout';
import { UserRole, User, Prescription, DispenseLog } from '../types';
import { db } from '../store';
import { Scanner } from '../components/Scanner';
import { Search, User as UserIcon, Plus, History, Calendar, Pill, ShieldCheck, Smartphone, X, Activity, HeartPulse, ShieldAlert } from 'lucide-react';

export const DoctorDashboard: React.FC = () => {
  const [currentUser] = useState<User>(JSON.parse(localStorage.getItem('pl_current_user') || '{}'));
  const [showScanner, setShowScanner] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [consentData, setConsentData] = useState({ phone: '', otp: '' });
  
  const [selectedPatient, setSelectedPatient] = useState<User | null>(null);
  const [history, setHistory] = useState<Prescription[]>([]);
  const [dispenseLogs, setDispenseLogs] = useState<DispenseLog[]>([]);
  const [meds, setMeds] = useState([{ name: '', brand: '', dosage: '', quantity: 1 }]);

  const refreshPatientData = (patientId: string) => {
    setHistory(db.getPatientPrescriptions(patientId));
    setDispenseLogs(db.getDispenseLogsByPatient(patientId));
  };

  const handleScan = (value: string) => {
    const patient = db.getUserById(value) || db.getPatientByPhoneOrCaregiverPhone(value);
    const targetPhone = patient ? patient.phone : value;
    
    if (isEmergencyMode) {
      // Direct access in emergency
      const p = db.findOrCreatePatient(targetPhone);
      setSelectedPatient(p);
      refreshPatientData(p.id);
      setShowScanner(false);
    } else {
      setConsentData({ phone: targetPhone, otp: '' });
      setShowScanner(false);
      setShowConsent(true);
    }
  };

  const handleVerify = () => {
    if (!isEmergencyMode && consentData.otp !== '123456') { 
      alert("Invalid OTP. Use 123456"); 
      return; 
    }
    const patient = db.findOrCreatePatient(consentData.phone);
    if (patient) {
      setSelectedPatient(patient);
      refreshPatientData(patient.id);
      setShowConsent(false);
    }
  };

  const handleSubmit = () => {
    if (!selectedPatient) return;
    if (meds.some(m => !m.name)) {
      alert("Please fill in medicine name.");
      return;
    }
    const pres: Prescription = {
      id: `pres_${Date.now()}`,
      patientId: selectedPatient.id,
      doctorId: currentUser.id,
      doctorName: currentUser.name,
      doctorPhone: currentUser.phone,
      date: new Date().toISOString(),
      isEmergency: isEmergencyMode,
      medicines: meds.map(m => ({ ...m, status: 'PENDING' }))
    };
    db.addPrescription(pres);
    refreshPatientData(selectedPatient.id);
    setMeds([{ name: '', brand: '', dosage: '', quantity: 1 }]);
    alert(isEmergencyMode ? "EMERGENCY Prescription Issued." : "Prescription synced successfully.");
  };

  return (
    <Layout role={UserRole.DOCTOR} userName={currentUser.name} isEmergency={isEmergencyMode}>
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-blue-50">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Activity size={18} className="text-blue-600" /> Clinical Diagnosis
            </h3>

            {/* Emergency Toggle */}
            <div className="flex items-center justify-between p-3 bg-red-50 border border-red-100 rounded-2xl mb-4 transition-all">
              <div className="flex items-center gap-2 text-red-700 font-black text-[10px] uppercase tracking-wider">
                <ShieldAlert size={16} /> Emergency Mode
              </div>
              <button 
                onClick={() => setIsEmergencyMode(!isEmergencyMode)}
                className={`w-12 h-6 rounded-full relative transition-colors focus:outline-none ${isEmergencyMode ? 'bg-red-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${isEmergencyMode ? 'left-7' : 'left-1'}`}></div>
              </button>
            </div>

            <button 
              onClick={() => {
                if(isEmergencyMode) {
                  const phone = prompt("Enter Patient/Caregiver Phone for Emergency Access:");
                  if(phone) handleVerify(); // Reuse verify logic
                  // For simplicity in the prompt, we'll use the modal but it will bypass OTP check
                  setShowConsent(true);
                } else {
                  setShowConsent(true);
                }
              }} 
              className={`w-full py-3 rounded-xl font-bold mb-3 transition-colors shadow-md ${isEmergencyMode ? 'bg-red-600 hover:bg-red-700 text-white shadow-red-100' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-100'}`}
            >
              {isEmergencyMode ? 'Emergency Patient Search' : 'Verify Patient / Caregiver'}
            </button>
            
            <div className="flex items-center gap-4 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-4">
              <div className="h-px bg-slate-100 flex-1"></div>
              <span>QR Link</span>
              <div className="h-px bg-slate-100 flex-1"></div>
            </div>
            
            <button 
              onClick={() => setShowScanner(true)} 
              className="w-full bg-slate-50 border border-slate-200 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-100 transition-colors text-slate-600"
            >
              <Smartphone size={18} /> {isEmergencyMode ? 'Emergency QR Scan' : 'Scan Health Card'}
            </button>
          </div>

          {selectedPatient && (
            <div className={`rounded-3xl p-6 border animate-in fade-in slide-in-from-bottom-2 duration-500 ${isEmergencyMode ? 'bg-red-50 border-red-100' : 'bg-blue-50/50 border-blue-100'}`}>
              <div className="flex items-center gap-4 mb-4">
                <div className={`w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border ${isEmergencyMode ? 'text-red-600 border-red-100' : 'text-blue-600 border-blue-100'}`}>
                  <UserIcon size={24} />
                </div>
                <div>
                  <p className="font-black text-slate-900 leading-tight">{selectedPatient.name}</p>
                  <p className={`text-xs font-bold opacity-75 ${isEmergencyMode ? 'text-red-700' : 'text-blue-700'}`}>{selectedPatient.phone}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className={`text-[10px] font-black bg-white border px-3 py-1.5 rounded-lg inline-flex items-center gap-2 shadow-sm ${isEmergencyMode ? 'text-red-600 border-red-100' : 'text-blue-600 border-blue-100'}`}>
                  <ShieldCheck size={14} /> {isEmergencyMode ? 'EMERGENCY SESSION' : 'CLINICAL SESSION ACTIVE'}
                </p>
                {selectedPatient.caregiverName && (
                  <p className="text-[10px] text-slate-500 font-bold px-1">
                    Caregiver: {selectedPatient.caregiverName} ({selectedPatient.caregiverRelationship})
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-6">
          {selectedPatient ? (
            <>
              <div className={`bg-white rounded-3xl p-8 shadow-sm border ${isEmergencyMode ? 'border-red-100' : 'border-blue-50'}`}>
                <h3 className="font-black text-xl mb-6 flex items-center gap-2 text-slate-900 tracking-tight">
                  <Plus className={isEmergencyMode ? 'text-red-600' : 'text-blue-600'} /> 
                  {isEmergencyMode ? 'Emergency Prescription' : 'Digital Prescription'}
                </h3>
                <div className="space-y-4">
                  {meds.map((m, i) => (
                    <div key={i} className={`grid grid-cols-2 md:grid-cols-4 gap-3 p-5 rounded-2xl border ${isEmergencyMode ? 'bg-red-50/30 border-red-50' : 'bg-slate-50/50 border-slate-100'}`}>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase">Medicine</label>
                        <input className="w-full border-none bg-white rounded-lg p-2 text-sm outline-none ring-1 ring-slate-200 focus:ring-blue-400" placeholder="e.g. Paracetamol" value={m.name} onChange={e => { const n = [...meds]; n[i].name = e.target.value; setMeds(n); }} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase">Brand</label>
                        <input className="w-full border-none bg-white rounded-lg p-2 text-sm outline-none ring-1 ring-slate-200 focus:ring-blue-400" placeholder="e.g. Dolo" value={m.brand} onChange={e => { const n = [...meds]; n[i].brand = e.target.value; setMeds(n); }} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase">Dosage</label>
                        <input className="w-full border-none bg-white rounded-lg p-2 text-sm outline-none ring-1 ring-slate-200 focus:ring-blue-400" placeholder="1-0-1" value={m.dosage} onChange={e => { const n = [...meds]; n[i].dosage = e.target.value; setMeds(n); }} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase">Qty</label>
                        <input type="number" className="w-full border-none bg-white rounded-lg p-2 text-sm outline-none ring-1 ring-slate-200 focus:ring-blue-400" placeholder="10" value={m.quantity} onChange={e => { const n = [...meds]; n[i].quantity = parseInt(e.target.value) || 0; setMeds(n); }} />
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-4 pt-2">
                    <button onClick={() => setMeds([...meds, { name: '', brand: '', dosage: '', quantity: 1 }])} className={`${isEmergencyMode ? 'text-red-600' : 'text-blue-600'} text-sm font-black hover:opacity-80 flex items-center gap-1`}>
                      <Plus size={16} /> Add Medicine Row
                    </button>
                    <button onClick={handleSubmit} className={`flex-1 py-3.5 rounded-2xl font-black shadow-lg shadow-blue-100 transition-all uppercase tracking-wider text-sm ${isEmergencyMode ? 'bg-red-600 text-white' : 'bg-blue-600 text-white'}`}>
                      Issue {isEmergencyMode ? 'Emergency' : 'Secure'} Prescription
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
                <h3 className="font-black text-xl mb-6 flex items-center gap-2 text-slate-900 tracking-tight">
                  <History className="text-blue-600" /> Patient Clinical History
                </h3>
                <div className="space-y-8 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-slate-100">
                  {history.map(pres => (
                    <div key={pres.id} className="relative pl-8">
                      <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full bg-white border-4 shadow-sm z-10 ${pres.isEmergency ? 'border-red-500' : 'border-blue-500'}`}></div>
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1.5 tracking-widest"><Calendar size={12} /> {new Date(pres.date).toLocaleString()}</p>
                          {pres.isEmergency && <span className="text-[8px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-black uppercase">Emergency Record</span>}
                        </div>
                        <div className="grid md:grid-cols-2 gap-3">
                          {pres.medicines.map((m, i) => {
                            const log = dispenseLogs.find(l => l.prescriptionId === pres.id && l.medicineName === m.name);
                            return (
                              <div key={i} className="bg-slate-50 px-4 py-4 rounded-2xl border border-slate-100 hover:border-blue-100 transition-colors">
                                <div className="flex items-center gap-3 mb-2">
                                  <div className={`p-2 rounded-xl bg-white shadow-sm ${m.status === 'DISPENSED' ? 'text-green-600' : 'text-orange-400'}`}>
                                    <Pill size={16} />
                                  </div>
                                  <div>
                                    <span className="font-black text-slate-800 text-sm block leading-none">{m.name}</span>
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">{m.brand}</span>
                                  </div>
                                  <span className={`ml-auto text-[9px] font-black px-2 py-0.5 rounded-md border ${m.status === 'DISPENSED' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-orange-50 text-orange-700 border-orange-100'}`}>{m.status}</span>
                                </div>
                                {log && (
                                  <div className="mt-2 pt-2 border-t border-slate-100">
                                    <p className="text-[9px] text-slate-500 font-bold leading-tight">
                                      Dispensed by <span className="text-blue-600">{log.pharmacyName}</span>
                                    </p>
                                    <p className="text-[8px] text-slate-400 font-medium">{new Date(log.timestamp).toLocaleString()}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {history.length === 0 && (
                    <div className="py-12 text-center text-slate-400">
                      <History size={48} className="mx-auto mb-4 opacity-10" />
                      <p className="font-bold text-sm">No clinical records found for this patient profile.</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="h-96 bg-slate-50/50 rounded-[2.5rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 p-12 text-center">
              <div className="p-6 bg-white rounded-full shadow-sm mb-6 text-slate-200">
                <HeartPulse size={64} strokeWidth={1} />
              </div>
              <p className="font-black text-slate-600 text-lg tracking-tight">Awaiting Patient Validation</p>
              <p className="text-sm mt-2 max-w-xs font-medium text-slate-400">Search by Patient/Caregiver phone number or scan their Health QR to start diagnosis.</p>
            </div>
          )}
        </div>
      </div>

      {showConsent && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-md">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
            <div className={`${isEmergencyMode ? 'bg-red-600' : 'bg-blue-600'} p-8 text-white flex justify-between items-center`}>
              <div>
                <h3 className="font-black text-xl tracking-tight">{isEmergencyMode ? 'EMERGENCY ACCESS' : 'Clinical Consent'}</h3>
                <p className="text-blue-100 text-xs font-medium opacity-80 mt-1">{isEmergencyMode ? 'Bypassing OTP for critical care' : 'Validate Patient or Caregiver phone number'}</p>
              </div>
              <button onClick={() => setShowConsent(false)} className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors"><X size={24}/></button>
            </div>
            <div className="p-8 space-y-5">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Phone Number (Patient/Caregiver)</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 font-black outline-none focus:ring-2 focus:ring-blue-500 transition-all text-lg" placeholder="10-digit number" value={consentData.phone} onChange={e => setConsentData({...consentData, phone: e.target.value.replace(/\D/g, '').slice(0, 10)})} />
              </div>
              {!isEmergencyMode && (
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Safety OTP (Dummy: 123456)</label>
                  <input className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 font-black text-center tracking-[0.5em] outline-none focus:ring-2 focus:ring-blue-500 transition-all text-2xl" placeholder="000000" maxLength={6} value={consentData.otp} onChange={e => setConsentData({...consentData, otp: e.target.value.replace(/\D/g, '')})} />
                </div>
              )}
              {isEmergencyMode && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-700 text-[10px] font-black uppercase text-center">
                  OTP Bypass Enabled for Emergency Access
                </div>
              )}
              <button onClick={handleVerify} className={`w-full text-white py-4 rounded-2xl font-black shadow-xl uppercase tracking-widest text-sm mt-4 ${isEmergencyMode ? 'bg-red-600 shadow-red-100' : 'bg-blue-600 shadow-blue-100'}`}>
                {isEmergencyMode ? 'Direct Access' : 'Initialize Session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showScanner && <Scanner onScan={handleScan} onClose={() => setShowScanner(false)} title={isEmergencyMode ? "Emergency Scan" : "Scan Health Card"} />}
    </Layout>
  );
};
