/**
 * ClassSelectionPage — Android-TV-inspired, graphite/metallic light theme.
 *
 * Semester badge appears immediately on year select (independent API call).
 * Section tiles load in parallel. Subject tiles load after section is picked.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAttendanceStore } from '../store/attendanceStore';
import {
  getFacultyYears,
  getFacultySemester,
  getFacultySections,
  getFacultySubjects,
  FacultySection,
  FacultySubject,
  SemesterInfo,
} from '../lib/api';

// ---------------------------------------------------------------------------
// Tile grid
// ---------------------------------------------------------------------------
function TileGrid<T extends { id: string; label: string; sublabel?: string }>({
  items, selected, onSelect, gridId,
}: {
  items: T[];
  selected: string | null;
  onSelect: (id: string) => void;
  gridId: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const cols = window.innerWidth >= 1024 ? 4 : window.innerWidth >= 640 ? 3 : 2;
    let next = idx;
    if      (e.key === 'ArrowRight') next = Math.min(idx + 1, items.length - 1);
    else if (e.key === 'ArrowLeft')  next = Math.max(idx - 1, 0);
    else if (e.key === 'ArrowDown')  next = Math.min(idx + cols, items.length - 1);
    else if (e.key === 'ArrowUp')    next = Math.max(idx - cols, 0);
    else return;
    e.preventDefault();
    refs.current[next]?.focus();
  };

  return (
    <div id={gridId} role="listbox" aria-label={gridId}
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {items.map((item, idx) => {
        const active = item.id === selected;
        return (
          <button
            key={item.id}
            ref={el => { refs.current[idx] = el; }}
            role="option"
            aria-selected={active}
            onClick={() => onSelect(item.id)}
            onKeyDown={e => handleKeyDown(e, idx)}
            style={active ? {
              background: 'linear-gradient(135deg, #2C2C34 0%, #1A1A1F 60%, #111118 100%)',
              borderColor: '#1A1A1F',
              transform: 'scale(1.03)',
            } : {
              background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F7F9 100%)',
              borderColor: '#D4D4DC',
            }}
            className={[
              'relative px-5 py-5 text-left border rounded-xl transition-all',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1F]',
              'focus-visible:ring-offset-2 focus-visible:ring-offset-[#F0F0F2]',
              'active:scale-95 shadow-sm hover:shadow-md',
              active
                ? 'text-white shadow-[0_4px_20px_rgba(26,26,31,0.25)]'
                : 'text-[#1A1A1F] hover:border-[#6B6B75]',
            ].join(' ')}
          >
            <span className="block text-lg font-black leading-tight">{item.label}</span>
            {item.sublabel && (
              <span className={`block text-xs mt-1.5 tracking-wider uppercase ${active ? 'text-[#9999A5]' : 'text-[#6B6B75]'}`}>
                {item.sublabel}
              </span>
            )}
            {active && (
              <span
                className="absolute top-3 right-3 w-2 h-2 rounded-full"
                style={{ background: 'linear-gradient(135deg, #9999A5, #FFFFFF)' }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

function RowLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="mb-4">
      <p className="text-xs tracking-[0.25em] text-[#9999A5] uppercase">{label}</p>
      {hint && <p className="text-[#B7860B] text-xs mt-0.5">{hint}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
const ClassSelectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { facultyInfo, selectClassContext, isAuthenticated } = useAttendanceStore();

  useEffect(() => {
    if (!isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  const [availableYears,    setAvailableYears]    = useState<number[]>([]);
  const [sections,          setSections]          = useState<FacultySection[]>([]);
  const [subjects,          setSubjects]          = useState<FacultySubject[]>([]);
  const [semInfo,           setSemInfo]           = useState<SemesterInfo | null>(null);
  const [parityOverride,    setParityOverride]    = useState<'odd' | 'even' | null>(null);
  const [selectedYear,      setSelectedYear]      = useState<number | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [loadingYears,      setLoadingYears]      = useState(true);
  const [loadingSemester,   setLoadingSemester]   = useState(false);
  const [loadingSections,   setLoadingSections]   = useState(false);
  const [loadingSubjects,   setLoadingSubjects]   = useState(false);
  const [error,             setError]             = useState('');

  useEffect(() => {
    getFacultyYears()
      .then(({ years }) => setAvailableYears(years))
      .catch(err => setError(err.message))
      .finally(() => setLoadingYears(false));
  }, []);

  useEffect(() => {
    if (!selectedYear) return;
    setSelectedSectionId(null);
    setSelectedSubjectId(null);
    setSections([]);
    setSubjects([]);
    setSemInfo(null);
    setParityOverride(null);

    setLoadingSemester(true);
    getFacultySemester(selectedYear)
      .then(info => setSemInfo(info))
      .catch(err => setError(err.message))
      .finally(() => setLoadingSemester(false));

    setLoadingSections(true);
    getFacultySections(selectedYear)
      .then(({ sections: s }) => setSections(s))
      .catch(err => setError(err.message))
      .finally(() => setLoadingSections(false));
  }, [selectedYear]);

  useEffect(() => {
    if (!selectedYear || !semInfo?.isAmbiguous || parityOverride === null) return;
    setLoadingSemester(true);
    getFacultySemester(selectedYear, parityOverride)
      .then(info => {
        setSemInfo(info);
        if (selectedSectionId) fetchSubjects(selectedYear, selectedSectionId, parityOverride);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoadingSemester(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parityOverride]);

  const fetchSubjects = useCallback(async (year: number, sectionId: string, override: 'odd' | 'even' | null) => {
    setLoadingSubjects(true);
    setSelectedSubjectId(null);
    setSubjects([]);
    try {
      const res = await getFacultySubjects(year, sectionId, override ?? undefined);
      setSemInfo({ semester: res.semester, parity: res.parity, isAmbiguous: res.isAmbiguous });
      setSubjects(res.subjects);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingSubjects(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedYear || !selectedSectionId) return;
    fetchSubjects(selectedYear, selectedSectionId, parityOverride);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSectionId]);

  const yearTiles    = availableYears.map(y => ({ id: String(y), label: `Year ${y}`, sublabel: ['','1st year','2nd year','3rd year','4th year'][y] }));
  const sectionTiles = sections.map(s => ({ id: s._id, label: `Section ${s.name}`, sublabel: s.branch }));
  const subjectTiles = subjects.map(s => ({ id: s._id, label: s.subjectCode, sublabel: s.subjectName }));
  const activeParity = parityOverride ?? semInfo?.parity ?? null;

  const handleNext = () => {
    if (!selectedYear || !selectedSectionId || !selectedSubjectId || !semInfo) return;
    const subj = subjects.find(s => s._id === selectedSubjectId)!;
    const sect = sections.find(s => s._id === selectedSectionId)!;
    selectClassContext({ id: subj._id, code: subj.subjectCode, name: subj.subjectName, sectionId: selectedSectionId, sectionName: `Section ${sect.name} · ${sect.branch}`, semester: semInfo.semester, year: selectedYear });
    navigate('/attendance');
  };

  const canProceed = !!(selectedYear && selectedSectionId && selectedSubjectId);

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #E8E8EE 0%, #F4F4F7 60%, #DCDCE4 100%)' }}>

      {/* Top bar */}
      <div className="sticky top-0 z-10 border-b border-[#D4D4DC] px-8 py-4 flex items-center justify-between"
        style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #F7F7F9 100%)', backdropFilter: 'blur(8px)' }}>
        <span className="text-xs tracking-[0.3em] text-[#9999A5] uppercase">SmartAttend</span>
        {facultyInfo && (
          <span className="text-sm font-medium text-[#3D3D45]">{facultyInfo.name}</span>
        )}
      </div>

      <div className="max-w-5xl mx-auto px-6 sm:px-10 pt-10 pb-28 space-y-10">

        <div>
          <h1 className="text-4xl font-black text-[#1A1A1F] leading-tight mb-1">Select your class</h1>
          <p className="text-[#6B6B75] text-sm">Pick year, section, and subject to begin.</p>
        </div>

        {/* Year */}
        <section>
          <RowLabel label="Year" />
          {loadingYears ? (
            <p className="text-sm text-[#9999A5] animate-pulse">Loading…</p>
          ) : availableYears.length === 0 ? (
            <p className="text-sm text-[#6B6B75]">No classes assigned to your account.</p>
          ) : (
            <TileGrid items={yearTiles} selected={selectedYear ? String(selectedYear) : null} onSelect={id => setSelectedYear(Number(id))} gridId="year-selector" />
          )}
        </section>

        {/* Semester badge — instant on year pick */}
        {selectedYear && (
          <section>
            <RowLabel label="Semester" hint={semInfo?.isAmbiguous ? 'Summer gap — auto-picked, tap to override' : undefined} />
            {loadingSemester ? (
              <div className="inline-flex items-center gap-3 px-5 py-3 border border-[#D4D4DC] rounded-xl bg-white animate-pulse">
                <span className="text-lg font-black text-[#9999A5]">Computing…</span>
              </div>
            ) : semInfo ? (
              <div className="flex flex-wrap items-center gap-3">
                {/* Metallic silver badge */}
                <div
                  className="inline-flex items-center gap-3 px-5 py-3 rounded-xl border"
                  style={{
                    background: 'linear-gradient(135deg, #FFFFFF 0%, #E8E8EE 50%, #D4D4DC 100%)',
                    borderColor: semInfo.isAmbiguous ? '#B7860B' : '#C0C0CA',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 8px rgba(0,0,0,0.08)',
                  }}
                >
                  <span className="text-xl font-black text-[#1A1A1F]">Semester {semInfo.semester}</span>
                  <span
                    className="text-xs font-bold tracking-widest uppercase px-2 py-0.5 rounded"
                    style={{
                      background: activeParity === 'odd'
                        ? 'linear-gradient(135deg, #2C2C34, #1A1A1F)'
                        : 'linear-gradient(135deg, #E8E8EE, #D4D4DC)',
                      color: activeParity === 'odd' ? '#FFFFFF' : '#3D3D45',
                    }}
                  >
                    {activeParity}
                  </span>
                </div>

                {semInfo.isAmbiguous && (
                  <button
                    onClick={() => setParityOverride(activeParity === 'odd' ? 'even' : 'odd')}
                    className="px-4 py-2 rounded-lg border text-xs font-semibold tracking-wider uppercase transition-colors focus:outline-none"
                    style={{ borderColor: '#B7860B', color: '#B7860B', background: '#FFFBEB' }}
                  >
                    Switch to {activeParity === 'odd' ? 'even' : 'odd'}
                  </button>
                )}

                {semInfo.isAmbiguous && (
                  <p className="w-full text-xs mt-0.5" style={{ color: '#B7860B' }}>
                    Defaulting to <strong>{semInfo.parity}</strong> (most recently concluded).
                    Use "Switch" if the new semester has already started.
                  </p>
                )}
              </div>
            ) : null}
          </section>
        )}

        {/* Section */}
        {selectedYear && (
          <section>
            <RowLabel label="Section" />
            {loadingSections ? (
              <p className="text-sm text-[#9999A5] animate-pulse">Loading sections…</p>
            ) : sections.length === 0 ? (
              <p className="text-sm text-[#6B6B75]">No sections found for Year {selectedYear}.</p>
            ) : (
              <TileGrid items={sectionTiles} selected={selectedSectionId} onSelect={id => setSelectedSectionId(id)} gridId="section-selector" />
            )}
          </section>
        )}

        {/* Subject */}
        {selectedSectionId && (
          <section>
            <RowLabel label="Subject" />
            {loadingSubjects ? (
              <p className="text-sm text-[#9999A5] animate-pulse">Loading subjects…</p>
            ) : subjects.length === 0 ? (
              <p className="text-sm text-[#6B6B75]">
                No subjects found for this section &amp; semester.
                {semInfo?.isAmbiguous && ' Try switching the semester above.'}
              </p>
            ) : (
              <TileGrid items={subjectTiles} selected={selectedSubjectId} onSelect={id => setSelectedSubjectId(id)} gridId="subject-selector" />
            )}
          </section>
        )}

        {error && <p role="alert" className="text-sm text-[#C0392B]">{error}</p>}

      </div>

      {/* Fixed CTA */}
      <div
        className="fixed bottom-0 inset-x-0 border-t border-[#D4D4DC] px-6 sm:px-10 py-4 flex items-center justify-between gap-4"
        style={{ background: 'linear-gradient(180deg, rgba(247,247,249,0.95) 0%, rgba(240,240,242,0.98) 100%)', backdropFilter: 'blur(12px)' }}
      >
        <p className="text-sm text-[#6B6B75] hidden sm:block">
          {canProceed && semInfo
            ? (() => {
                const subj = subjects.find(s => s._id === selectedSubjectId);
                const sect = sections.find(s => s._id === selectedSectionId);
                return `${subj?.subjectName} · Section ${sect?.name} · Sem ${semInfo.semester}`;
              })()
            : 'Complete all selections above'}
        </p>
        <button
          onClick={handleNext}
          disabled={!canProceed}
          className="ml-auto px-8 py-3 rounded-lg text-white font-bold text-sm tracking-widest uppercase transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1F] focus-visible:ring-offset-2 disabled:opacity-30 disabled:cursor-not-allowed shadow-lg"
          style={{ background: 'linear-gradient(135deg, #2C2C34 0%, #1A1A1F 60%, #111118 100%)' }}
        >
          Start class →
        </button>
      </div>

    </div>
  );
};

export default ClassSelectionPage;
