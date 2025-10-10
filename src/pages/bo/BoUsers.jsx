import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../api/axiosConfig'; // Adjust the import path as needed
import BoSidebar from '../../components/bo/BoSidebar';
import BoNavbar from '../../components/bo/BoNavbar';
import BoUsersTable from '../../components/bo/BoUsersTable';
import BoPagination from '../../components/bo/BoPagination';
import BoConfirmationModal from '../../components/bo/BoConfirmationModal';
import BoAddUserModal from '../../components/bo/BoAddUserModal';
import BoSearchInput from '../../components/bo/BoSearchInput';

const itemsPerPage = 10;

const roleHierarchy = {
    'Super Admin': 1,
    'Admin': 2,
    'Manager': 3,
};

const BoUsers = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [userData, setUserData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [totalFilteredItems, setTotalFilteredItems] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [selectedRole, setSelectedRole] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [displayedUsers, setDisplayedUsers] = useState([]);
    const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
    const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
    const [modalConfig, setModalConfig] = useState({});
    const [userToUpdateId, setUserToUpdateId] = useState(null);

    const fetchUsers = useCallback(async (page, query = '') => {
        setLoading(true);
        setError(null);
        try {
            let url = `/bo/bo-users?page=${page}&limit=${itemsPerPage}`;
            if (query) {
                url = `/bo/bo-users/search?q=${query}&page=${page}&limit=${itemsPerPage}`;
            }

            const response = await apiClient.get(url);
            const usersArray = response.data.data || [];

            if (!Array.isArray(usersArray)) {
                throw new Error("Invalid data format received from server.");
            }

            const mappedData = usersArray.map(user => ({
                id: user.user_id,
                name: user.full_name,
                email: user.email,
                role: user.Roles && user.Roles.length > 0 ? user.Roles[0].role_name : 'No Role',
                dateJoined: new Date(user.createdAt).toLocaleDateString(),
                status: user.is_active ? 'Active' : 'Inactive',
            }));

            setUserData(mappedData);
            setTotalFilteredItems(response.data.pagination.totalItems);
        } catch (err) {
            setError('Failed to fetch users. Please try again later.');
            console.error(err);
            setUserData([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers(currentPage, searchTerm);
    }, [currentPage, searchTerm, fetchUsers]);

    useEffect(() => {
        let processedData = [...userData];
        if (selectedRole !== 'all') {
            processedData = processedData.filter(user => user.role === selectedRole);
        }
        processedData.sort((a, b) => {
            const roleComparison = (roleHierarchy[a.role] || 999) - (roleHierarchy[b.role] || 999);
            if (roleComparison !== 0) return roleComparison;
            return a.name.localeCompare(b.name);
        });
        setDisplayedUsers(processedData);
    }, [userData, selectedRole]);

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const handleSearchSubmit = () => {
        setSearchTerm(searchInput);
        setCurrentPage(1);
    };

    const handleClearSearch = () => {
        setSearchInput('');
        setSearchTerm('');
        setCurrentPage(1);
    };

    // UPDATED to send the country_name
    const handleAddUser = async ({ fullName, email, role }) => {
        try {
            await apiClient.post('/bo/bo-users', {
                full_name: fullName,
                email: email,
                role_name: role,
            });
            setIsAddUserModalOpen(false);
            // Fetch the page where the new user might appear (usually the first or last)
            fetchUsers(1, '');
        } catch (err) {
            console.error('Failed to add user:', err);
            // Optionally, you can pass an error message back to the modal
        }
    };

    const handleToggleStatus = (userId) => {
        const user = userData.find(u => u.id === userId);
        if (!user) return;
        setUserToUpdateId(userId);
        const isActivating = user.status === 'Inactive';
        setModalConfig({
            iconClass: isActivating ? 'ri-checkbox-circle-line text-green-600' : 'ri-close-circle-line text-red-600',
            title: isActivating ? 'Activate User?' : 'Deactivate User?',
            message: `Are you sure you want to set "${user.name}" to ${isActivating ? 'Active' : 'Inactive'}?`,
            confirmButtonText: isActivating ? 'Yes, Activate' : 'Yes, Deactivate',
            confirmButtonClass: isActivating ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white',
        });
        setIsConfirmationModalOpen(true);
    };

    const confirmStatusChange = async () => {
        if (!userToUpdateId) return;
        try {
            await apiClient.patch(`/bo/bo-user/${userToUpdateId}/status`);
            fetchUsers(currentPage, searchTerm);
        } catch (err) {
            console.error('Failed to update user status:', err);
        } finally {
            closeModal();
        }
    };

    const closeModal = () => {
        setIsConfirmationModalOpen(false);
        setUserToUpdateId(null);
    };

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div className="flex min-h-screen bg-bo-bg-light dark:bg-bo-bg-dark">
            <BoSidebar isOpen={isSidebarOpen} onClose={toggleSidebar} />
            {isSidebarOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" onClick={toggleSidebar}></div>
            )}

            <div className={`flex-grow transition-all duration-300 ${isSidebarOpen ? 'lg:ml-64' : ''}`}>
                <BoNavbar onSidebarToggle={toggleSidebar} headerTitle="Staff Management" />

                <main className="p-6 sm:p-8">
                    <div className="max-w-7xl mx-auto">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                            <div>
                                <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Staff Users</h2>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage all internal staff users for the back office.</p>
                            </div>
                            <div>
                                <button
                                    className="bg-primary text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-primary-dark transition-colors flex items-center gap-2"
                                    onClick={() => setIsAddUserModalOpen(true)}
                                >
                                    <i className="ri-add-line"></i>
                                    <span>Add New User</span>
                                </button>
                            </div>
                        </div>

                        <div className="bg-bo-surface-light dark:bg-bo-surface-dark rounded-xl shadow-md">
                            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row items-center gap-4">
                                <BoSearchInput
                                    value={searchInput}
                                    onChange={setSearchInput}
                                    onSearch={handleSearchSubmit}
                                    onClear={handleClearSearch}
                                    placeholder="Search by name or email..."
                                    activeSearchTerm={searchTerm}
                                    className="w-full md:w-auto"
                                />
                                <select
                                    id="role-filter"
                                    className="w-full md:w-auto py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-bo-bg-light dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                    value={selectedRole}
                                    onChange={(e) => setSelectedRole(e.target.value)}
                                >
                                    <option value="all">All Roles</option>
                                    <option value="Super Admin">Super Admin</option>
                                    <option value="Admin">Admin</option>
                                    <option value="Manager">Manager</option>
                                </select>
                            </div>

                            {loading ? (
                                <div className="text-center py-16">Loading users...</div>
                            ) : error ? (
                                <div className="text-center py-16 text-red-500">{error}</div>
                            ) : (
                                <BoUsersTable users={displayedUsers} onToggleStatus={handleToggleStatus} />
                            )}

                            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-center">
                                {!loading && totalFilteredItems > 0 && (
                                    <BoPagination
                                        currentPage={currentPage}
                                        totalItems={totalFilteredItems}
                                        itemsPerPage={itemsPerPage}
                                        onPageChange={handlePageChange}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            <BoConfirmationModal
                isOpen={isConfirmationModalOpen}
                onClose={closeModal}
                {...modalConfig}
                onConfirm={confirmStatusChange}
            />
            <BoAddUserModal
                isOpen={isAddUserModalOpen}
                onClose={() => setIsAddUserModalOpen(false)}
                onAddUser={handleAddUser}
            />
        </div>
    );
};

export default BoUsers;