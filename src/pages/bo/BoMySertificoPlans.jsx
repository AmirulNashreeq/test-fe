import React, { useState, useEffect, useMemo, useRef } from 'react';
import BoSidebar from '../../components/bo/BoSidebar'; // Assuming you have these components
import BoNavbar from '../../components/bo/BoNavbar';   // Assuming you have these components
import BoSearchInput from '../../components/bo/BoSearchInput';

// REMOVED: Initial hardcoded plan data is no longer needed.

const ITEMS_PER_PAGE = 10;

const BoMySertificoPlans = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [plans, setPlans] = useState([]); // <-- FIX: Initialized as empty array
    const [searchTerm, setSearchTerm] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [countryFilter, setCountryFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);

    // API handling variables
    const [isLoading, setIsLoading] = useState(true); // To show loading indicator
    // REMOVED: Unnecessary individual state variables (planName, price, etc.)

    // --- NEW: Expanded maps for country and currency based on API data ---
    const countryMap = {
        "MY": "Malaysia",
        "ID": "Indonesia",
        "SG": "Singapore",
        "AU": "Australia",
        "BN": "Brunei"
    };

    const currencyMap = {
        "MY": "RM",
        "ID": "IDR",
        "SG": "SGD",
        "AU": "AUD",
        "BN": "BND"
    };


    // --- FIX: useEffect to fetch data from the API ---
    useEffect(() => {
        const fetchMySertificoPlans = async () => {
            setIsLoading(true);
            try {
                const response = await fetch('http://127.0.0.1:3000/api/plans/MySertifico', {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        // Assuming you store the auth token in localStorage
                        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                    },
                });

                if (!response.ok) {
                    throw new Error('Failed to fetch mysertifico plans data');
                }

                const result = await response.json();

                // Map API data to the format expected by the frontend components
                const formattedPlans = result.data.map(plan => ({
                    id: plan.plan_id,
                    planName: plan.plan_name,
                    price: parseFloat(plan.price),
                    pricePerToken: parseFloat(plan.price_pertoken),
                    tokenAllocation: plan.token_allocation,
                    status: plan.status ? 'Active' : 'Inactive',
                    countryCode: plan.country_code,
                    country: countryMap[plan.country_code] || plan.country_code,
                    currency: currencyMap[plan.country_code] || plan.country_code,
                }));

                setPlans(formattedPlans);

            } catch (error) {
                console.error('Error fetching mysertifico plans data:', error);
                // Optionally, set an error state here to display a message in the UI
            } finally {
                setIsLoading(false);
            }
        };
        fetchMySertificoPlans();
    }, []); // Empty dependency array ensures this runs only once on component mount

    // Modal States
    const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null); // null for 'add' mode, plan object for 'edit' mode
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [planToDelete, setPlanToDelete] = useState(null);

    // Memoized filtering logic (operates on the fetched data)
    const filteredPlans = useMemo(() => {
        return plans.filter(plan => {
            const matchesSearch = plan.planName.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCountry = countryFilter === 'all' || plan.countryCode === countryFilter;
            return matchesSearch && matchesCountry;
        });
    }, [plans, searchTerm, countryFilter]);

    // Memoized pagination logic
    const paginatedPlans = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredPlans.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredPlans, currentPage]);

    const totalPages = Math.ceil(filteredPlans.length / ITEMS_PER_PAGE);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, countryFilter]);

    // --- Handlers (No changes needed for these) ---
    const handleAddPlan = () => {
        setEditingPlan(null);
        setIsPlanModalOpen(true);
    };

    const handleEditPlan = (plan) => {
        setEditingPlan(plan);
        setIsPlanModalOpen(true);
    };

    const handleDeletePlan = (plan) => {
        setPlanToDelete(plan);
        setIsConfirmModalOpen(true);
    };

    const confirmDelete = () => {
        // Note: This only removes the plan from the frontend state.
        // A real implementation would require a DELETE API call here.
        setPlans(prevPlans => prevPlans.filter(p => p.id !== planToDelete.id));
        setIsConfirmModalOpen(false);
        setPlanToDelete(null);
    };

    const handleSavePlan = (formData) => {
         // Note: This only updates the frontend state.
        // A real implementation would require a POST (add) or PUT (edit) API call here.
        if (formData.id) { // Edit mode
            setPlans(prevPlans => prevPlans.map(p => p.id === formData.id ? { ...p, ...formData } : p));
        } else { // Add mode
            const newId = Math.random().toString(36).substr(2, 9); // Placeholder ID
            const newPlan = {
                ...formData,
                id: newId,
                status: 'Active' // Default status
            };
            setPlans(prevPlans => [...prevPlans, newPlan]);
        }
        setIsPlanModalOpen(false);
    };

    const handleSearchSubmit = () => {
        setSearchTerm(searchInput);
        setCurrentPage(1);
    };

    const handleClearSearch = () => {
        setSearchInput('');
        setSearchTerm('');
        setCurrentPage(1);
    }

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    return (
        <div className="min-h-screen bg-bo-bg-light dark:bg-bo-bg-dark transition-colors duration-300">
            <BoSidebar isOpen={isSidebarOpen} onClose={toggleSidebar} />
            {isSidebarOpen && (
                <div
                    id="sidebar-overlay"
                    className="fixed inset-0 bg-black bg-opacity-50 z-40"
                    onClick={toggleSidebar}
                ></div>
            )}
            <div className={`transition-all duration-300 ${isSidebarOpen ? 'lg:ml-64' : ''}`}>
                <BoNavbar
                    onSidebarToggle={() => setIsSidebarOpen(!isSidebarOpen)}
                    headerTitle="MySertifico Plans"
                />

                <main className="p-6 sm:p-8">
                    <div className="max-w-7xl mx-auto">
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                            <div>
                                <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Subscription Plans</h2>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage MySertifico subscription plans and pricing for each country.</p>
                            </div>
                            <button onClick={handleAddPlan} className="bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 px-4 rounded-lg inline-flex items-center gap-2 transition-colors w-full sm:w-auto">
                                <i className="ri-add-line"></i>
                                <span>Add New Plan</span>
                            </button>
                        </div>

                        {/* Main Content Card */}
                        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md">
                            {/* Toolbar: Search & Filter */}
                            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row flex-wrap items-center gap-4">
                                <BoSearchInput
                                    value={searchInput}
                                    onChange={setSearchInput}
                                    onSearch={handleSearchSubmit}
                                    onClear={handleClearSearch}
                                    placeholder="Search by plan name..."
                                    activeSearchTerm={searchTerm}
                                    className="w-full md:w-auto"
                                />

                                <select
                                    value={countryFilter}
                                    onChange={(e) => setCountryFilter(e.target.value)}
                                    className="w-full md:w-auto py-2.5 px-4 text-gray-700 dark:text-slate-200 border border-gray-400 dark:border-gray-500 rounded-md bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
                                >
                                    <option value="all">All Countries</option>
                                    <option value="MY">Malaysia</option>
                                    <option value="ID">Indonesia</option>
                                    <option value="SG">Singapore</option>
                                    <option value="AU">Australia</option>
                                    <option value="BN">Brunei</option>
                                </select>
                            </div>

                            {/* Plans List */}
                            <PlansTable
                                plans={paginatedPlans}
                                onEdit={handleEditPlan}
                                onDelete={handleDeletePlan}
                                page={currentPage}
                                isLoading={isLoading} // <-- Pass loading state
                            />

                            {/* Pagination */}
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    </div>
                </main>
            </div>

            {/* Modals */}
            <PlanModal
                isOpen={isPlanModalOpen}
                onClose={() => setIsPlanModalOpen(false)}
                onSave={handleSavePlan}
                plan={editingPlan}
            />
            <ConfirmationModal
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={confirmDelete}
                plan={planToDelete}
            />
        </div>
    );
};

// --- Sub-components ---

// --- FIX: PlansTable now handles the loading state ---
const PlansTable = ({ plans, onEdit, onDelete, page, isLoading }) => {
    if (isLoading) {
        return (
            <div className="text-center py-16">
                <i className="ri-loader-4-line text-6xl text-gray-400 animate-spin mb-4"></i>
                <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Loading Plans...</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Fetching data from the server.</p>
            </div>
        );
    }

    if (plans.length === 0) {
        return (
            <div className="text-center py-16">
                <i className="ri-search-eye-line text-6xl text-gray-400 mb-4"></i>
                <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">No Plans Found</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Your search or filter did not match any plans.</p>
            </div>
        );
    }

    const startIndex = (page - 1) * ITEMS_PER_PAGE;

    return (
        <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                        <tr>
                            <th className="px-6 py-3">#</th>
                            <th className="px-6 py-3">Plan Name</th>
                            <th className="px-6 py-3">Country</th>
                            <th className="px-6 py-3">Price Per Topup</th>
                            <th className="px-6 py-3">Token Allocation</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {plans.map((plan, index) => <PlanRowDesktop key={plan.id} plan={plan} index={startIndex + index} onEdit={onEdit} onDelete={onDelete} />)}
                    </tbody>
                </table>
            </div>
            {/* Mobile List */}
            <div className="block md:hidden">
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {plans.map(plan => <PlanRowMobile key={plan.id} plan={plan} onEdit={onEdit} onDelete={onDelete} />)}
                </div>
            </div>
        </>
    );
};

const PlanRowDesktop = ({ plan, index, onEdit, onDelete }) => {
    const statusClass = plan.status === 'Active'
        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
        : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';

    return (
        <tr className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600/20">
            <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{index + 1}</td>
            <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">{plan.planName}</td>
            <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{plan.country}</td>
            {/* FIX: Use `plan.currency` instead of non-existent `plan.pricePerTopup` */}
            <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{plan.currency} {plan.price.toLocaleString()}</td>
            <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{plan.tokenAllocation.toLocaleString()}</td>
            <td className="px-6 py-4">
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusClass}`}>{plan.status}</span>
            </td>
            <td className="px-6 py-4 text-right flex justify-end items-center gap-2">
                <button onClick={() => onEdit(plan)} className="p-2 text-gray-500 hover:text-teal-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" title="Edit Plan"><i className="ri-pencil-line"></i></button>
                <button onClick={() => onDelete(plan)} className="p-2 text-red-500 hover:text-white rounded-lg hover:bg-red-500" title="Delete Plan"><i className="ri-delete-bin-line"></i></button>
            </td>
        </tr>
    );
};

const PlanRowMobile = ({ plan, onEdit, onDelete }) => {
    // --- FIX: Use tokenAllocation from API instead of recalculating ---
    const tokens = plan.tokenAllocation;
    const statusClass = plan.status === 'Active'
        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
        : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';

    return (
        <div className="p-4 flex justify-between items-center">
            <div>
                <div className="font-medium text-gray-900 dark:text-white">{plan.planName} ({plan.countryCode})</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{plan.currency} {plan.price.toLocaleString()} for {tokens.toLocaleString()} tokens</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">≈ {plan.currency} {plan.pricePerToken.toFixed(2)} per token</div>
                <div className="mt-2">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusClass}`}>{plan.status}</span>
                </div>
            </div>
            <div className="flex flex-col items-center gap-2">
                <button onClick={() => onEdit(plan)} className="p-2 text-gray-500 hover:text-teal-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" title="Edit Plan"><i className="ri-pencil-line"></i></button>
                <button onClick={() => onDelete(plan)} className="p-2 text-red-500 hover:text-white rounded-lg hover:bg-red-500" title="Delete Plan"><i className="ri-delete-bin-line"></i></button>
            </div>
        </div>
    );
};

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;

    const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

    return (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-center">
            <nav className="flex items-center gap-x-1">
                <button type="button" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className="min-h-[38px] min-w-[38px] py-2 px-2.5 inline-flex justify-center items-center gap-x-2 text-sm rounded-lg text-gray-800 hover:bg-gray-100 focus:outline-none focus:bg-gray-100 disabled:opacity-50 disabled:pointer-events-none dark:text-white dark:hover:bg-white/10 dark:focus:bg-white/10"><i className="ri-arrow-left-s-line"></i></button>
                {pages.map(page => (
                    <button key={page} type="button" onClick={() => onPageChange(page)} className={`min-h-[38px] min-w-[38px] flex justify-center items-center ${currentPage === page ? 'bg-teal-600 text-white' : 'text-gray-800 hover:bg-gray-100'} py-2 px-3 text-sm rounded-lg focus:outline-none focus:bg-gray-100 disabled:opacity-50 disabled:pointer-events-none dark:text-white dark:hover:bg-white/10 dark:focus:bg-white/10`}>{page}</button>
                ))}
                <button type="button" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className="min-h-[38px] min-w-[38px] py-2 px-2.5 inline-flex justify-center items-center gap-x-2 text-sm rounded-lg text-gray-800 hover:bg-gray-100 focus:outline-none focus:bg-gray-100 disabled:opacity-50 disabled:pointer-events-none dark:text-white dark:hover:bg-white/10 dark:focus:bg-white/10"><i className="ri-arrow-right-s-line"></i></button>
            </nav>
        </div>
    );
};

// --- NOTE: The Modal components below do not need changes for the GET request,
// --- but would need API calls in their `onSave` and `onConfirm` handlers for full functionality.

const PlanModal = ({ isOpen, onClose, onSave, plan }) => {
    const [formData, setFormData] = useState({});
    const [formError, setFormError] = useState('');
    const modalPanelRef = useRef(null);

    const currencyMap = { MY: 'RM', ID: 'IDR', SG: 'SGD', '': '...' };

    useEffect(() => {
        if (plan) { // Edit mode
            setFormData({ ...plan });
        } else { // Add mode
            setFormData({
                id: null,
                countryCode: '',
                planName: '',
                price: '',
                pricePerToken: ''
            });
        }
        setFormError('');
    }, [plan, isOpen]);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                modalPanelRef.current?.classList.remove('opacity-0', 'scale-95');
            }, 10);
        }
    }, [isOpen]);

    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const { countryCode, planName, price, pricePerToken } = formData;
        if (!countryCode || !planName.trim() || !price || !pricePerToken || parseFloat(price) < 0 || parseFloat(pricePerToken) <= 0) {
            setFormError('All fields are required and must be valid numbers.');
            return;
        }
        onSave({
            ...formData,
            price: parseFloat(price),
            pricePerToken: parseFloat(pricePerToken),
            currency: currencyMap[countryCode]
        });
    };

    const handleClose = () => {
        modalPanelRef.current?.classList.add('opacity-0', 'scale-95');
        setTimeout(onClose, 200);
    };

    const calculatedTokens = useMemo(() => {
        const price = parseFloat(formData.price);
        const pricePerToken = parseFloat(formData.pricePerToken);
        if (!isNaN(price) && !isNaN(pricePerToken) && pricePerToken > 0) {
            return Math.floor(price / pricePerToken).toLocaleString();
        }
        return '';
    }, [formData.price, formData.pricePerToken]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 z-[120] flex items-center justify-center p-4">
            <div ref={modalPanelRef} className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md transform transition-all opacity-0 scale-95 my-auto">
                <form onSubmit={handleSubmit}>
                    <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                        <h3 className="font-poppins font-bold text-lg text-gray-800 dark:text-white">{plan ? 'Edit Plan' : 'Add New Plan'}</h3>
                        <button type="button" onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-white"><i className="ri-close-line text-2xl"></i></button>
                    </div>
                    <div className="p-6 space-y-4">
                        <div className="space-y-4">
                            <div>
                                <label htmlFor="countryCode" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Country</label>
                                <select id="countryCode" value={formData.countryCode || ''} onChange={handleChange} className="mt-1 block w-full px-4 py-2.5 text-gray-900 dark:text-white border border-gray-400 dark:border-gray-500 rounded-md shadow-sm focus:border-teal-600 focus:ring-teal-600 bg-white dark:bg-gray-700">
                                    <option value="">Select Country</option>
                                    <option value="MY">Malaysia (MY)</option>
                                    <option value="ID">Indonesia (ID)</option>
                                    <option value="SG">Singapore (SG)</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="planName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Plan Name</label>
                                <input type="text" id="planName" value={formData.planName || ''} onChange={handleChange} className="mt-1 block w-full px-4 py-2.5 text-gray-900 dark:text-white border border-gray-400 dark:border-gray-500 rounded-md shadow-sm focus:border-teal-600 focus:ring-teal-600 bg-white dark:bg-gray-700" placeholder="e.g., Enterprise Plan" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Topup Price ({currencyMap[formData.countryCode]})</label>
                            <input type="number" id="price" step="any" value={formData.price || ''} onChange={handleChange} className="mt-1 block w-full px-4 py-2.5 text-gray-900 dark:text-white border border-gray-400 dark:border-gray-500 rounded-md shadow-sm focus:border-teal-600 focus:ring-teal-600 bg-white dark:bg-gray-700" />
                        </div>
                        <div>
                            <label htmlFor="pricePerToken" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Price Per Token ({currencyMap[formData.countryCode]})</label>
                            <input type="number" id="pricePerToken" step="any" value={formData.pricePerToken || ''} onChange={handleChange} className="mt-1 block w-full px-4 py-2.5 text-gray-900 dark:text-white border border-gray-400 dark:border-gray-500 rounded-md shadow-sm focus:border-teal-600 focus:ring-teal-600 bg-white dark:bg-gray-700" />
                        </div>
                        <div>
                            <label htmlFor="tokens-calculated" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tokens (Auto-calculated)</label>
                            <input type="text" id="tokens-calculated" value={calculatedTokens} className="mt-1 block w-full px-4 py-2.5 text-gray-900 dark:text-white border border-gray-400 dark:border-gray-500 rounded-md shadow-sm bg-gray-200 dark:bg-gray-800/50 cursor-not-allowed" readOnly />
                        </div>
                        {formError && <small className="text-red-500">{formError}</small>}
                    </div>
                    <div className="px-6 py-4 bg-gray-50 dark:bg-slate-900/50 border-t border-gray-200 dark:border-gray-700 flex justify-end items-center space-x-3">
                        <button type="button" onClick={handleClose} className="bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors">Cancel</button>
                        <button type="submit" className="bg-teal-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-teal-700 transition-colors">{plan ? 'Save Changes' : 'Add Plan'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ConfirmationModal = ({ isOpen, onClose, onConfirm, plan }) => {
    const modalPanelRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                modalPanelRef.current?.classList.remove('opacity-0', 'scale-95');
            }, 10);
        }
    }, [isOpen]);

    const handleClose = () => {
        modalPanelRef.current?.classList.add('opacity-0', 'scale-95');
        setTimeout(onClose, 200);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 z-[130] flex items-center justify-center p-4">
            <div ref={modalPanelRef} className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm transform transition-all opacity-0 scale-95">
                <div className="p-6 text-center">
                    <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4">
                        <i className="ri-error-warning-line text-4xl text-red-600 dark:text-red-400"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Delete Plan?</h3>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Are you sure you want to delete the "{plan?.planName}" for {plan?.countryCode}? This action cannot be undone.
                    </p>
                </div>
                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700/50 flex justify-center space-x-3">
                    <button onClick={handleClose} className="bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors w-full">Cancel</button>
                    <button onClick={onConfirm} className="text-white font-semibold py-2 px-4 rounded-lg w-full bg-red-600 hover:bg-red-700">Yes, Delete</button>
                </div>
            </div>
        </div>
    );
};

export default BoMySertificoPlans;