import React, { useState, useEffect, ChangeEvent, MouseEvent } from 'react';

interface Version {
  version: number;
  content: string;
  date: Date;
  approved: boolean;
}

interface Prompt {
  id: string;
  title: string;
  department: string;
  function: string;
  description: string;
  tags: string[];
  versions: Version[];
  externalLinks: string[];
  status: 'approved' | 'pending';
}

const mockPrompts: Prompt[] = [
  {
    id: '1',
    title: 'Customer Analysis',
    department: 'Marketing',
    function: 'Data Analysis',
    description: 'Analyze customer behavior patterns using AI to generate insights on purchasing trends and preferences.',
    tags: ['analytics', 'customer', 'insights'],
    versions: [{ version: 1, content: 'Initial prompt content...', date: new Date(), approved: true }],
    externalLinks: ['https://drive.google.com/example-sop.pdf'],
    status: 'approved'
  },
  {
    id: '2',
    title: 'Code Review',
    department: 'Engineering',
    function: 'Development',
    description: 'Review code snippets for best practices and optimization suggestions using AI assistance.',
    tags: ['coding', 'review', 'optimization'],
    versions: [{ version: 1, content: 'Review the following code...', date: new Date(), approved: true }],
    externalLinks: [],
    status: 'approved'
  }
];

const App: React.FC = () => {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [isManager, setIsManager] = useState<boolean>(false);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [formData, setFormData] = useState<Partial<Prompt>>({
    title: '', department: '', function: '', description: '', tags: [], externalLinks: []
  });
  const [loginStatus, setLoginStatus] = useState<'loggedOut' | 'employee' | 'manager'>('loggedOut');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionLog, setActionLog] = useState<string[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('prompts');
    setPrompts(saved ? JSON.parse(saved) : mockPrompts);
  }, []);

  useEffect(() => {
    localStorage.setItem('prompts', JSON.stringify(prompts));
  }, [prompts]);

  const logAction = (action: string) => {
    const timestamp = new Date().toISOString();
    setActionLog(prev => [...prev, `${timestamp}: ${action}`]);
    console.log('Audit Log:', action);
  };

  const handleLogin = (role: 'employee' | 'manager') => {
    setLoginStatus(role);
    setIsManager(role === 'manager');
    logAction(`User logged in as ${role}`);
  };

  const filteredPrompts = prompts.filter(prompt =>
    prompt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prompt.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prompt.function.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prompt.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prompt.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAddOrUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description) return;

    const tagsArray = formData.tags ? (typeof formData.tags === 'string' ? formData.tags.split(',').map(t => t.trim()) : formData.tags) : [];
    const linksArray = formData.externalLinks ? (typeof formData.externalLinks === 'string' ? formData.externalLinks.split(',').map(l => l.trim()) : formData.externalLinks) : [];

    if (isEditMode && selectedPrompt) {
      const updatedPrompts = prompts.map(p => {
        if (p.id === selectedPrompt.id) {
          const newVersion = {
            version: p.versions.length + 1,
            content: formData.description || '',
            date: new Date(),
            approved: p.status === 'approved' ? false : p.status === 'pending'
          };
          return {
            ...p,
            title: formData.title || p.title,
            department: formData.department || p.department,
            function: formData.function || p.function,
            description: formData.description || p.description,
            tags: tagsArray,
            versions: [...p.versions, newVersion],
            externalLinks: linksArray,
            status: 'pending' as const
          };
        }
        return p;
      });
      setPrompts(updatedPrompts);
      logAction(`Prompt ${selectedPrompt.id} updated and set to pending`);
    } else {
      const newPrompt: Prompt = {
        id: Date.now().toString(),
        title: formData.title,
        department: formData.department || 'General',
        function: formData.function || 'General',
        description: formData.description,
        tags: tagsArray,
        versions: [{
          version: 1,
          content: formData.description,
          date: new Date(),
          approved: false
        }],
        externalLinks: linksArray,
        status: 'pending'
      };
      setPrompts([...prompts, newPrompt]);
      logAction(`New prompt ${newPrompt.id} created`);
    }
    setShowAddModal(false);
    setIsEditMode(false);
    setSelectedPrompt(null);
    setFormData({ title: '', department: '', function: '', description: '', tags: [], externalLinks: [] });
  };

  const handleDelete = (id: string) => {
    setPrompts(prompts.filter(p => p.id !== id));
    logAction(`Prompt ${id} deleted`);
  };

  const handleApprove = (promptId: string) => {
    if (!isManager) return;
    const updated = prompts.map(p => {
      if (p.id === promptId) {
        const latestVersion = p.versions[p.versions.length - 1];
        return {
          ...p,
          status: 'approved' as const,
          versions: p.versions.map((v, i) => i === p.versions.length - 1 ? { ...v, approved: true } : v)
        };
      }
      return p;
    });
    setPrompts(updated);
    logAction(`Prompt ${promptId} approved`);
  };

  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    logAction(`Prompt ${id} content copied`);
  };

  const handleExport = (prompt: Prompt) => {
    const data = JSON.stringify(prompt, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prompt.title.replace(/\s+/g, '_')}.json`;
    a.click();
    logAction(`Prompt ${prompt.id} exported`);
  };

  const handlePrint = (content: string) => {
    const printWindow = window.open('', '', 'width=800,height=600');
    if (printWindow) {
      printWindow.document.write(`<pre>${content}</pre>`);
      printWindow.document.close();
      printWindow.print();
    }
    logAction('Prompt printed');
  };

  if (loginStatus === 'loggedOut') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
          <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">Corporate Login</h1>
          <div className="space-y-4">
            <button onClick={() => handleLogin('employee')} className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-semibold">Login as Employee</button>
            <button onClick={() => handleLogin('manager')} className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors font-semibold">Login as Knowledge Manager</button>
          </div>
          <p className="text-sm text-gray-500 mt-6 text-center">Mock SSO integration with corporate OAuth would replace this in production</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-lg border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">AI Prompt Library</h1>
              <span className="hidden sm:inline-block bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm font-semibold">v1.0</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto items-center">
              <input
                type="text"
                placeholder="Search by title, dept, tags..."
                value={searchTerm}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 lg:w-80 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
              <button onClick={() => { setShowAddModal(true); setIsEditMode(false); }} className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-semibold shadow-md hover:shadow-lg">Add Prompt</button>
              <button onClick={() => setLoginStatus('loggedOut')} className="text-gray-600 hover:text-gray-800 font-medium">Logout</button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-semibold mb-2">Total Prompts</h3>
            <p className="text-3xl font-bold">{prompts.length}</p>
          </div>
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-semibold mb-2">Approved</h3>
            <p className="text-3xl font-bold">{prompts.filter(p => p.status === 'approved').length}</p>
          </div>
          <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-semibold mb-2">Pending Review</h3>
            <p className="text-3xl font-bold">{prompts.filter(p => p.status === 'pending').length}</p>
          </div>
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-semibold mb-2">Your Role</h3>
            <p className="text-xl font-bold capitalize">{isManager ? 'Manager' : 'Employee'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPrompts.map(prompt => (
            <div key={prompt.id} className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-shadow duration-300 overflow-hidden border border-gray-100">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-gray-800 line-clamp-2">{prompt.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${prompt.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {prompt.status}
                  </span>
                </div>
                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="font-semibold">Dept:</span>
                    <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-xs font-medium">{prompt.department}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="font-semibold">Function:</span>
                    <span>{prompt.function}</span>
                  </div>
                  <p className="text-gray-600 text-sm line-clamp-3 leading-relaxed">{prompt.description}</p>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {prompt.tags.slice(0, 3).map((tag, idx) => (
                    <span key={idx} className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-medium border border-indigo-100">{tag}</span>
                  ))}
                  {prompt.tags.length > 3 && <span className="text-gray-400 text-xs font-medium">+{prompt.tags.length - 3}</span>}
                </div>
                <div className="flex gap-2 pt-4 border-t border-gray-100">
                  <button onClick={() => setSelectedPrompt(prompt)} className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors font-semibold shadow-sm hover:shadow">View Details</button>
                  {isManager && prompt.status === 'pending' && <button onClick={() => handleApprove(prompt.id)} className="bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors font-semibold">Approve</button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {selectedPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50" onClick={() => setSelectedPrompt(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-screen overflow-y-auto" onClick={(e: MouseEvent) => e.stopPropagation()}>
            <div className="p-6 sm:p-8 border-b border-gray-200">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">{selectedPrompt.title}</h2>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-semibold">{selectedPrompt.department}</span>
                    <span className="bg-purple-50 text-purple-700 px-3 py-1 rounded-full font-semibold">{selectedPrompt.function}</span>
                    <span className={`px-3 py-1 rounded-full font-semibold ${selectedPrompt.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{selectedPrompt.status}</span>
                  </div>
                </div>
                <button onClick={() => setSelectedPrompt(null)} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div>
                  <h3 className="text-lg font-bold text-gray-700 mb-3">Full Description</h3>
                  <p className="text-gray-600 bg-gray-50 p-4 rounded-lg leading-relaxed border border-gray-200">{selectedPrompt.description}</p>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-700 mb-3">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedPrompt.tags.map((tag, idx) => (
                      <span key={idx} className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-full text-sm font-medium border border-indigo-100">{tag}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mb-8">
                <h3 className="text-lg font-bold text-gray-700 mb-4">Version History</h3>
                <div className="space-y-4 max-h-64 overflow-y-auto bg-gray-50 p-4 rounded-lg border border-gray-200">
                  {selectedPrompt.versions.map((version, idx) => (
                    <div key={idx} className={`p-4 rounded-lg border ${version.approved ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold text-gray-700">Version {version.version}</span>
                        <span className="text-sm text-gray-500">{version.date.toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm text-gray-600 bg-white p-3 rounded border border-gray-100">{version.content}</p>
                    </div>
                  ))}
                </div>
              </div>

              {selectedPrompt.externalLinks.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-gray-700 mb-4">Linked Documents</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedPrompt.externalLinks.map((link, idx) => (
                      <a key={idx} href={link} target="_blank" rel="noopener noreferrer" className="bg-blue-50 text-blue-700 p-4 rounded-lg hover:bg-blue-100 transition-colors border border-blue-100 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <span className="font-medium truncate">Document {idx + 1}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-6 border-t border-gray-200">
                <button onClick={() => handleCopy(selectedPrompt.description, selectedPrompt.id)} className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold shadow-md hover:shadow-lg flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                  {copiedId === selectedPrompt.id ? 'Copied!' : 'Copy Prompt'}
                </button>
                <button onClick={() => handleExport(selectedPrompt)} className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold shadow-md hover:shadow-lg flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Export JSON
                </button>
                <button onClick={() => handlePrint(selectedPrompt.description)} className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors font-semibold shadow-md hover:shadow-lg flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                  Print
                </button>
                <button onClick={() => { setIsEditMode(true); setFormData(selectedPrompt); setShowAddModal(true); setSelectedPrompt(null); }} className="bg-yellow-600 text-white px-6 py-3 rounded-lg hover:bg-yellow-700 transition-colors font-semibold shadow-md hover:shadow-lg flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  Suggest Edit
                </button>
                <button onClick={() => { handleDelete(selectedPrompt.id); setSelectedPrompt(null); }} className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors font-semibold shadow-md hover:shadow-lg flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-screen overflow-y-auto p-6 sm:p-8" onClick={(e: MouseEvent) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">{isEditMode ? 'Edit Prompt' : 'Add New Prompt'}</h2>
            <form onSubmit={handleAddOrUpdate} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Title *</label>
                  <input type="text" value={formData.title || ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, title: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Department</label>
                  <select value={formData.department || ''} onChange={(e: ChangeEvent<HTMLSelectElement>) => setFormData({ ...formData, department: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all">
                    <option value="">Select Department</option>
                    <option>Marketing</option>
                    <option>Engineering</option>
                    <option>Sales</option>
                    <option>HR</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Function</label>
                <input type="text" value={formData.function || ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, function: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Description *</label>
                <textarea value={formData.description || ''} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all h-32 resize-none" required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Tags (comma separated)</label>
                <input type="text" value={Array.isArray(formData.tags) ? formData.tags.join(', ') : ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, tags: e.target.value.split(',').map(t => t.trim()) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" placeholder="analytics, ai, customer" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">External Links (comma separated)</label>
                <input type="text" value={Array.isArray(formData.externalLinks) ? formData.externalLinks.join(', ') : ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, externalLinks: e.target.value.split(',').map(l => l.trim()) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" placeholder="https://drive.google.com/..." />
              </div>
              <div className="flex gap-4 pt-6 border-t border-gray-200">
                <button type="submit" className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors font-semibold shadow-md hover:shadow-lg">{isEditMode ? 'Save Changes' : 'Create Prompt'}</button>
                <button type="button" onClick={() => { setShowAddModal(false); setIsEditMode(false); setFormData({}); }} className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-300 transition-colors font-semibold">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-xl p-4 max-w-sm w-full border border-gray-200 z-30">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          Recent Actions (Audit Log)
        </h3>
        <div className="text-xs text-gray-600 space-y-1 max-h-48 overflow-y-auto bg-gray-50 p-3 rounded border border-gray-100">
          {actionLog.slice(-5).map((log, idx) => (
            <div key={idx} className="pb-1 border-b border-gray-200 last:border-0">{log}</div>
          ))}
          {actionLog.length === 0 && <div className="text-gray-400 italic">No actions logged yet</div>}
        </div>
      </div>

      <div className="fixed bottom-4 left-4 bg-white rounded-lg shadow-xl p-4 max-w-sm w-full border border-gray-200 z-30">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 1.763-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.5-.994.997 0 .96-.767 1.393-1.722 1.393-1.088 0-1.94-.502-1.94-1.393 0-.497.452-.893.994-.997C9.728 12.575 11 11.4 11 10c0-1.657-1.79-3-4-3-1.57 0-2.91.777-3.47 1.853M12 17h.01M19 12h.01" /></svg>
          Quick Help
        </h3>
        <ul className="text-xs text-gray-600 space-y-2 bg-gray-50 p-3 rounded border border-gray-100">
          <li className="flex items-start gap-2"><span className="font-semibold text-indigo-600">•</span> Use search to filter by any field</li>
          <li className="flex items-start gap-2"><span className="font-semibold text-indigo-600">•</span> Managers can approve pending edits</li>
          <li className="flex items-start gap-2"><span className="font-semibold text-indigo-600">•</span> All actions are logged for traceability</li>
          <li className="flex items-start gap-2"><span className="font-semibold text-indigo-600">•</span> Export and print from detail view</li>
          <li className="flex items-start gap-2"><span className="font-semibold text-indigo-600">•</span> Data persists in localStorage (mock backup)</li>
        </ul>
      </div>
    </div>
  );
};

export default App;