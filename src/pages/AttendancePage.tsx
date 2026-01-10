import React from 'react';
import { useAttendanceStore } from '../store/attendanceStore';
import QRCodeDisplay from '../components/QRCodeDisplay';

const AttendancePage: React.FC = () => {
  const { subjectInfo, facultyInfo } = useAttendanceStore();

  if (!subjectInfo || !facultyInfo) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Please login to view QR code for attendance.</p>
      </div>
    );
  }

  return (
    <QRCodeDisplay
      subjectCode={subjectInfo.code}
      facultyId={facultyInfo.id}
      sectionId={subjectInfo.sectionId}
    />
  );
};

export default AttendancePage;