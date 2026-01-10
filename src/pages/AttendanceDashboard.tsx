import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAttendanceStore } from '../store/attendanceStore';
import { getStudentsBySection, markAttendance as apiMarkAttendance, bulkUpdateAttendance, getAttendanceForReview, submitAttendance } from '../lib/api';
import { Check, X, ArrowLeft, Users, UserCheck, UserX, CheckSquare } from 'lucide-react';

const AttendanceDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    selectedSection,
    sectionNameToId,
    setSelectedSection,
    markAttendance,
    startAttendanceSession,
    submitAttendanceSession,
  } = useAttendanceStore();

  const [localAttendance, setLocalAttendance] = useState<Record<string, 'present' | 'absent'>>({});
  const [attendanceRecordId, setAttendanceRecordId] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectAllChecked, setSelectAllChecked] = useState(false);

  const { subjectInfo } = useAttendanceStore((state) => state);
  const [sectionStudents, setSectionStudents] = useState<any[]>([]);
  
  // Use subjectInfo's sectionId if available, otherwise fall back to selectedSection
  const sectionId = subjectInfo?.sectionId || sectionNameToId[selectedSection] || '';
  
  // Set selectedSection from subjectInfo if not already set
  useEffect(() => {
    if (subjectInfo && !selectedSection) {
      // Try to find the section name from sectionId
      // For now, just use a display name
      const sectionDisplay = `Section ${subjectInfo.sectionId.slice(-6)}`;
      setSelectedSection(sectionDisplay);
    }
  }, [subjectInfo, selectedSection, setSelectedSection]);

  useEffect(() => {
    if (!sectionId) {
      navigate('/qr-display');
      return;
    }

    // Load students
    const loadData = async () => {
      let mappedStudents: any[] = [];
      
      try {
        const apiStudents = await getStudentsBySection(sectionId);
        mappedStudents = apiStudents.map((s: any) => ({ 
          id: s._id, 
          name: s.name, 
          rollNumber: s.studentId 
        }));
        setSectionStudents(mappedStudents);
        
        // Update store if needed
        if (selectedSection) {
          const state = useAttendanceStore.getState();
          if (!state.students[selectedSection]) {
            useAttendanceStore.setState({
              students: { ...state.students, [selectedSection]: mappedStudents }
            });
          }
        }
      } catch (err) {
        console.error('Failed to load students:', err);
        return; // Exit if students couldn't be loaded
      }

      // Check if attendance already exists for today (only after students are loaded)
      if (mappedStudents.length > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        try {
          const existing = await getAttendanceForReview(sectionId, today.toISOString()) as any;
          if (existing && existing._id) {
            setAttendanceRecordId(existing._id);
            setIsSubmitted(existing.isSubmitted || false);
            
            // Load existing attendance
            const existingAttendance: Record<string, 'present' | 'absent'> = {};
            if (existing.records && Array.isArray(existing.records)) {
              existing.records.forEach((record: any) => {
                const studentId = record.student?._id || record.student;
                if (studentId) {
                  existingAttendance[studentId] = record.status === 'Present' ? 'present' : 'absent';
                }
              });
            }
            setLocalAttendance(existingAttendance);
          } else {
            // Create initial attendance record
            startAttendanceSession();
            // Mark all as absent initially
            const initialAttendance: Record<string, 'present' | 'absent'> = {};
            mappedStudents.forEach((student: any) => {
              initialAttendance[student.id] = 'absent';
            });
            setLocalAttendance(initialAttendance);
          }
        } catch (err) {
          // No existing attendance, start new session
          startAttendanceSession();
          const initialAttendance: Record<string, 'present' | 'absent'> = {};
          mappedStudents.forEach((student: any) => {
            initialAttendance[student.id] = 'absent';
          });
          setLocalAttendance(initialAttendance);
        }
      }
    };

    loadData();
  }, [sectionId, navigate, startAttendanceSession, selectedSection]);

  const handleToggleAttendance = (studentId: string, status: 'present' | 'absent') => {
    setLocalAttendance(prev => ({
      ...prev,
      [studentId]: status,
    }));
    markAttendance(studentId, status);
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectAllChecked(checked);
    const newAttendance: Record<string, 'present' | 'absent'> = { ...localAttendance };
    
    sectionStudents.forEach(student => {
      newAttendance[student.id] = checked ? 'present' : 'absent';
      markAttendance(student.id, checked ? 'present' : 'absent');
    });
    
    setLocalAttendance(newAttendance);
  };

  const handleUncheckAbsentees = () => {
    const newAttendance: Record<string, 'present' | 'absent'> = { ...localAttendance };
    
    sectionStudents.forEach(student => {
      if (newAttendance[student.id] === 'absent') {
        newAttendance[student.id] = 'present';
        markAttendance(student.id, 'present');
      }
    });
    
    setLocalAttendance(newAttendance);
    setSelectAllChecked(true);
  };

  const handleSubmit = async () => {
    if (isSubmitted) {
      alert('Attendance has already been submitted.');
      return;
    }

    setLoading(true);
    try {
      const records = sectionStudents.map(student => ({
        student: student.id,
        status: localAttendance[student.id] === 'present' ? 'Present' : 'Absent',
      }));

      if (attendanceRecordId) {
        // Update existing attendance
        if (sectionStudents.length > 0) {
          const studentIds = sectionStudents.map(s => s.id);
          await bulkUpdateAttendance(attendanceRecordId, {
            studentIds,
            status: 'Present',
          });
        }
        await submitAttendance(attendanceRecordId);
      } else {
        // Create new attendance
        await apiMarkAttendance({
          sectionId,
          date: new Date().toISOString(),
          markedBy: 'Faculty',
          records: records as Array<{ student: string; status: 'Present' | 'Absent' }>,
        });
      }

      setIsSubmitted(true);
      await submitAttendanceSession();
      alert('Attendance submitted successfully!');
      navigate('/qr-display');
    } catch (err) {
      console.error('Failed to submit attendance:', err);
      alert('Failed to submit attendance. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const presentCount = Object.values(localAttendance).filter(status => status === 'present').length;
  const absentCount = Object.values(localAttendance).filter(status => status === 'absent').length;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/qr-display')}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Back to QR Code</span>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Attendance Dashboard</h1>
          <div className="text-right">
            <p className="text-sm text-gray-600">{selectedSection}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-100">
            <div className="flex items-center space-x-2 mb-1">
              <Users className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-gray-600">Total</span>
            </div>
            <p className="text-xl font-bold text-blue-600">{sectionStudents.length}</p>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-100">
            <div className="flex items-center space-x-2 mb-1">
              <UserCheck className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-gray-600">Present</span>
            </div>
            <p className="text-xl font-bold text-green-600">{presentCount}</p>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-100">
            <div className="flex items-center space-x-2 mb-1">
              <UserX className="h-4 w-4 text-red-600" />
              <span className="text-sm font-medium text-gray-600">Absent</span>
            </div>
            <p className="text-xl font-bold text-red-600">{absentCount}</p>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-100">
            <div className="flex items-center space-x-2 mb-1">
              <CheckSquare className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-gray-600">Actions</span>
            </div>
            <p className="text-xs text-purple-600">Quick Updates</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-md p-4 border border-gray-100">
          <div className="flex flex-wrap gap-4 items-center">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectAllChecked}
                onChange={(e) => handleSelectAll(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="font-medium text-gray-700">Select All (Mark Everyone Present)</span>
            </label>
            
            <button
              onClick={handleUncheckAbsentees}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-2"
            >
              <Check className="h-4 w-4" />
              <span>Uncheck Absentees</span>
            </button>
          </div>
        </div>

        {/* Student List */}
        <div className="bg-white rounded-lg shadow-md border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Student List</h2>
          </div>
          
          <div className="divide-y divide-gray-200">
            {sectionStudents.map((student) => {
              const isPresent = localAttendance[student.id] === 'present';
              
              return (
                <div
                  key={student.id}
                  className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between"
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold">
                        {student.name.split(' ').map((n: string) => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{student.name}</h3>
                      <p className="text-sm text-gray-600">Roll No: {student.rollNumber || student.id}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => handleToggleAttendance(student.id, 'present')}
                      className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                        isPresent
                          ? 'bg-green-500 text-white hover:bg-green-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      <span>Present</span>
                    </button>
                    
                    <button
                      onClick={() => handleToggleAttendance(student.id, 'absent')}
                      className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                        !isPresent
                          ? 'bg-red-500 text-white hover:bg-red-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      <X className="h-4 w-4" />
                      <span>Absent</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Submit Button */}
        <div className="bg-white rounded-lg shadow-md p-4 border border-gray-100">
          <div className="flex justify-end">
            <button
              onClick={handleSubmit}
              disabled={loading || isSubmitted}
              className="px-6 py-3 bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-lg hover:from-green-700 hover:to-blue-700 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                  <span>Submitting...</span>
                </>
              ) : isSubmitted ? (
                <>
                  <Check className="h-5 w-5" />
                  <span>Submitted</span>
                </>
              ) : (
                <>
                  <Check className="h-5 w-5" />
                  <span>Submit Attendance</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceDashboard;

