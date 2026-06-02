import AppSidebar from '../AppSidebar';

export default function Pending() {
  return (
    <div className="app-shell">
      <AppSidebar role="volunteer" />
      <div className="page-content flex items-center justify-center p-8">
        <div className="card-padded max-w-md text-center">
          <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mb-2">Pending Approval</h2>
          <p className="text-sm text-neutral-500 leading-relaxed">
            Your volunteer account is waiting to be approved by the organizers. 
            Once approved, you will be able to access the scanner, timings, and task assignments.
          </p>
        </div>
      </div>
    </div>
  );
}
