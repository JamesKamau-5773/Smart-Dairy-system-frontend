import { useState } from 'react';
import BaseModal from '../ui/BaseModal';
import ProfileStatusTab from './employeeDrawer/ProfileStatusTab';
import FinancialsTab from './employeeDrawer/FinancialsTab';
import MedicalCertificationsTab from './employeeDrawer/MedicalCertificationsTab';
import { formatKenyanPhoneInput, normalizeEmployeeRole, normalizeKenyanPhone } from '../../lib/staffAccessForm';
import { staffCopy } from '../../i18n/staff';
import { getServerFieldErrors } from '../../lib/serverFieldErrors';

// The request's field names (snake or camel case, as sent) → the profile form's.
const PROFILE_SERVER_FIELDS = Object.freeze({
  fieldMap: {
    full_name: 'name',
    phone_number: 'phoneNumber',
    leave_start_date: 'leaveStartDate',
    leave_end_date: 'leaveEndDate',
    expected_return_date: 'leaveEndDate',
    expectedReturnDate: 'leaveEndDate',
  },
});

// The pay tab's fields as the backend names them (`base_salary` whichever spelling was sent, BR-042).
const FINANCIAL_SERVER_FIELDS = Object.freeze({ fieldMap: { base_salary: 'baseSalary' } });

const tabs = [
  { id: 'profile' },
  { id: 'financials' },
  { id: 'medical' },
];

function toNumber(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function toDateInput(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function createProfileData(staff) {
  return {
    // The stored name (the backend's `full_name`), not the shown one.
    name: staff.fullName ?? '',
    role: normalizeEmployeeRole(staff.role),
    phoneNumber: formatKenyanPhoneInput(staff.phoneNumber ?? ''),
    status: staff.status ?? 'ACTIVE',
    leaveType: staff.leaveType ?? '',
    leaveStartDate: toDateInput(staff.leaveStartDate),
    leaveEndDate: toDateInput(staff.leaveEndDate),
    unpaidLeaveDaysThisMonth: staff.unpaidLeaveDaysThisMonth ?? 0,
  };
}

export default function EmployeeDrawer({
  isOpen,
  staff,
  onClose,
  onSaveProfile,
  onSaveFinancials,
  onSaveMedical,
}) {
  const [activeTab, setActiveTab] = useState('profile');
  const [profileData, setProfileData] = useState(() => createProfileData(staff));
  const [profileErrors, setProfileErrors] = useState({});
  const [financialErrors, setFinancialErrors] = useState({});
  const [financialData, setFinancialData] = useState({
    baseSalary: staff.baseSalary ?? 0,
    monthlyDeduction: staff.monthlyDeduction ?? 0,
    advanceAmount: 0,
    loanBalance: staff.loanBalance ?? 0,
    statutoryDeductionsEnabled: staff.statutoryDeductionsEnabled,
  });
  const [medicalData, setMedicalData] = useState({
    certificationsText: Array.isArray(staff.medicalCertifications) ? staff.medicalCertifications.join(', ') : '',
    notes: staff.medicalNotes ?? '',
  });

  const isOnLeave = profileData.status === 'ON_LEAVE';

  if (!staff) {
    return null;
  }

  const handleProfileSubmit = (event) => {
    event.preventDefault();

    const phoneNumber = normalizeKenyanPhone(profileData.phoneNumber);
    const errors = {};
    if (!profileData.name.trim()) errors.name = staffCopy.validation.name;
    if (!profileData.role) errors.role = staffCopy.validation.role;
    if (!phoneNumber) errors.phoneNumber = staffCopy.validation.phone;
    if (Object.keys(errors).length) {
      setProfileErrors(errors);
      return;
    }

    Promise.resolve(onSaveProfile(staff.id, {
      ...profileData,
      name: profileData.name.trim(),
      phoneNumber,
      leaveType: isOnLeave ? profileData.leaveType : '',
      leaveStartDate: isOnLeave ? profileData.leaveStartDate || null : null,
      leaveEndDate: isOnLeave ? profileData.leaveEndDate || null : null,
      unpaidLeaveDaysThisMonth: isOnLeave ? toNumber(profileData.unpaidLeaveDaysThisMonth) : 0,
    })).catch((error) => {
      // The fields the backend names (`fields`): an unreadable leave date, a phone number as the
      // name (BR-033). The page has already said the save failed.
      const serverErrors = getServerFieldErrors(error, PROFILE_SERVER_FIELDS);
      if (Object.keys(serverErrors).length) setProfileErrors(serverErrors);
    });
  };

  const handleFinancialSubmit = (event) => {
    event.preventDefault();

    setFinancialErrors({});
    Promise.resolve(onSaveFinancials(staff.id, {
      baseSalary: toNumber(financialData.baseSalary),
      monthlyDeduction: toNumber(financialData.monthlyDeduction),
      advanceAmount: toNumber(financialData.advanceAmount),
      loanBalance: toNumber(financialData.loanBalance),
      statutoryDeductionsEnabled: financialData.statutoryDeductionsEnabled,
    })).catch((error) => {
      // A salary the backend can't read or refuses is marked; the page has said it wasn't saved.
      setFinancialErrors(getServerFieldErrors(error, FINANCIAL_SERVER_FIELDS));
    });
  };

  const handleMedicalSubmit = (event) => {
    event.preventDefault();

    onSaveMedical(staff.id, {
      medicalCertifications: medicalData.certificationsText
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      medicalNotes: medicalData.notes,
    });
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={staff.name}
      subtitle={staffCopy.drawer.subtitle}
    >
      <div className="space-y-5 text-gray-900">
        <div className="flex gap-4 border-b border-gray-200">
          {tabs.map((tab) => {
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center border-b-2 px-1 py-3 text-control transition-colors ${
                  activeTab === tab.id
                    ? 'border-brand text-gray-900'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {staffCopy.drawer.tabs[tab.id]}
              </button>
            );
          })}
        </div>

        {activeTab === 'profile' && (
          <ProfileStatusTab
            profileData={profileData}
            setProfileData={setProfileData}
            errors={profileErrors}
            setErrors={setProfileErrors}
            isOnLeave={isOnLeave}
            onSubmit={handleProfileSubmit}
            onClose={onClose}
          />
        )}

        {activeTab === 'financials' && (
          <FinancialsTab
            financialData={financialData}
            setFinancialData={setFinancialData}
            errors={financialErrors}
            setErrors={setFinancialErrors}
            onSubmit={handleFinancialSubmit}
            onClose={onClose}
          />
        )}

        {activeTab === 'medical' && (
          <MedicalCertificationsTab
            medicalData={medicalData}
            setMedicalData={setMedicalData}
            onSubmit={handleMedicalSubmit}
            onClose={onClose}
          />
        )}
      </div>
    </BaseModal>
  );
}
