import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAttendanceStore } from '../store/attendanceStore';
import QRCodeDisplay from '../components/QRCodeDisplay';

const AttendancePage: React.FC = () => {
  const { subjectInfo, facultyInfo } = useAttendanceStore();
  const navigate = useNavigate();

  if (!subjectInfo || !facultyInfo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-8 text-center"
        style={{ background: 'linear-gradient(160deg, #E8E8EE 0%, #F4F4F7 60%, #DCDCE4 100%)' }}>
        <p className="text-[#6B6B75] mb-6">No class selected. Please choose a class first.</p>
        <button
          onClick={() => navigate('/select-class')}
          className="px-8 py-3 rounded-lg text-white font-bold text-sm tracking-widest uppercase shadow-lg"
          style={{ background: 'linear-gradient(135deg, #2C2C34 0%, #1A1A1F 60%, #111118 100%)' }}
        >
          Select class
        </button>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ background: 'linear-gradient(160deg, #E8E8EE 0%, #F4F4F7 60%, #DCDCE4 100%)' }}
    >
      {/* Context header */}
      <div
        className="border-b border-[#D4D4DC] px-8 pt-8 pb-5"
        style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #F7F7F9 100%)' }}
      >
        <p className="text-xs tracking-[0.3em] text-[#9999A5] uppercase mb-1">SmartAttend · Live attendance</p>
        <h1 className="text-2xl font-black text-[#1A1A1F]">{subjectInfo.name}</h1>
        <p className="text-sm text-[#6B6B75] mt-0.5">
          {subjectInfo.code} &nbsp;·&nbsp; {subjectInfo.sectionName} &nbsp;·&nbsp; Semester {subjectInfo.semester}
        </p>
      </div>

      <div className="px-6 sm:px-10 py-8">
        <QRCodeDisplay
          subjectCode={subjectInfo.code}
          sectionId={subjectInfo.sectionId}
        />
      </div>

      {/* Switch class */}
      <div className="text-center pb-10">
        <button
          onClick={() => navigate('/select-class')}
          className="text-xs text-[#9999A5] hover:text-[#3D3D45] tracking-widest uppercase transition-colors focus:outline-none focus-visible:underline"
        >
          ← Switch class
        </button>
      </div>
    </div>
  );
};

export default AttendancePage;
