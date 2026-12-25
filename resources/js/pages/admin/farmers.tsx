import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Commodity, type Farmer, type Organization, type Program, type Variety } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { ArrowUpDown, MoreVertical, Download, Pencil, Plus, Search, Trash2, User, List, LayoutGrid, QrCode, Users, UserCheck, UserX, Clock, BarChart3, FileText, History, Calendar, Info, MapPin, Phone, Check } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { FarmersReportModal } from '@/components/farmers-report-modal';
import { RecordPropertiesModal } from '@/components/record-properties-modal';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { KpiCard } from '@/components/agro-profiler/kpi-card';
import { Pagination } from '@/components/agro-profiler/pagination';
import { ExportButtons } from '@/components/agro-profiler/export-buttons';
import { NarrativeCard } from '@/components/agro-profiler/narrative-card';
import { DashboardDateFilter, type DateRange } from '@/components/agro-profiler/dashboard-date-filter';
import { exportToCsv, exportToPdf } from '@/lib/export';
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ComprehensiveFarmerForm from './farmers/forms/comprehensive-farmer-form';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Farmers',
        href: '/admin/farmers',
    },
];

type SortField = 'last_name' | 'first_name' | 'rsbsa_number' | 'created_at';
type SortOrder = 'asc' | 'desc';

export default function Farmers() {
    const { farmers, categories, commodities, varieties, organizations, programs } = usePage<{
        farmers: Farmer[];
        categories: any[];
        commodities: Commodity[];
        varieties: Variety[];
        organizations: Organization[];
        programs: Program[];
    }>().props;

    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState<'list' | 'card'>(() => {
        // Initialize from localStorage if available
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('farmerViewMode');
            if (saved === 'card' || saved === 'list') {
                return saved;
            }
        }
        return 'list'; // Default to list view
    });
    const [sortField, setSortField] = useState<SortField>('last_name');
    const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = viewMode === 'card' ? 12 : 10;
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
    const [formData, setFormData] = useState<{
        rsbsa_number: string;
        first_name: string;
        last_name: string;
        middle_name: string;
        extension_name: string;
        sex: 'Male' | 'Female' | 'Other';
        birthdate: string;
        picture_id: string;
        enrollment_type: 'new' | 'updating';
        enrollment_updated_at: string;
        contact_number: string;
        landline_number: string;
        civil_status: 'single' | 'married' | 'widowed' | 'separated' | '';
        spouse_first_name: string;
        spouse_middle_name: string;
        spouse_surname: string;
        spouse_extension_name: string;
        house_lot_bldg_no_purok: string;
        street_sitio_subdv: string;
        barangay: string;
        municipality_city: string;
        province: string;
        region: string;
        place_of_birth_municipality: string;
        place_of_birth_province: string;
        place_of_birth_country: string;
        religion: 'christianity' | 'islam' | 'others' | '';
        is_household_head: boolean;
        household_head_first_name: string;
        household_head_middle_name: string;
        household_head_surname: string;
        household_head_extension_name: string;
        relationship_to_household_head: string;
        no_living_household_members: number;
        no_male_household_members: number;
        no_female_household_members: number;
        highest_formal_education: string;
        is_pwd: boolean;
        is_4ps_beneficiary: boolean;
        is_ip: boolean;
        ip_specify: string;
        government_id_type: string;
        government_id_number: string;
        government_ids: Array<{ id_type: string; id_number: string }>;
        farm_name: string;
        farm_parcels: any[];
        emergency_contact_first_name: string;
        emergency_contact_middle_name: string;
        emergency_contact_last_name: string;
        emergency_contact_extension_name: string;
        emergency_contact_number: string;
    }>({
        // Basic Info
        rsbsa_number: '',
        first_name: '',
        last_name: '',
        middle_name: '',
        extension_name: '',
        sex: 'Male' as 'Male' | 'Female' | 'Other',
        birthdate: '',
        picture_id: '',
        
        // Enrollment
        enrollment_type: 'new' as 'new' | 'updating',
        enrollment_updated_at: '',
        
        // Contact
        contact_number: '',
        landline_number: '',
        
        // Civil Status & Spouse
        civil_status: '' as 'single' | 'married' | 'widowed' | 'separated' | '',
        spouse_first_name: '',
        spouse_middle_name: '',
        spouse_surname: '',
        spouse_extension_name: '',
        
        // Address
        house_lot_bldg_no_purok: '',
        street_sitio_subdv: '',
        barangay: '',
        municipality_city: '',
        province: '',
        region: '',
        
        // Birthplace & Religion
        place_of_birth_municipality: '',
        place_of_birth_province: '',
        place_of_birth_country: 'Philippines',
        religion: '' as 'christianity' | 'islam' | 'others' | '',
        
        // Household
        is_household_head: false,
        household_head_first_name: '',
        household_head_middle_name: '',
        household_head_surname: '',
        household_head_extension_name: '',
        relationship_to_household_head: '',
        no_living_household_members: 0,
        no_male_household_members: 0,
        no_female_household_members: 0,
        
        // Education
        highest_formal_education: '' as 'pre_school' | 'elementary' | 'high_school_non_k12' | 'junior_hs_k12' | 'senior_hs_k12' | 'college' | 'vocational' | 'post_graduate' | 'none' | '',
        
        // Special Fields
        is_pwd: false,
        is_4ps_beneficiary: false,
        is_ip: false,
        ip_specify: '',
        
        // Government ID
        government_id_type: '',
        government_id_number: '',
        government_ids: [], // Array for multiple IDs
        
        // Farm Profile
        farm_name: '',
        farm_parcels: [], // Array of farm parcels
        
        // Emergency Contact
        emergency_contact_first_name: '',
        emergency_contact_middle_name: '',
        emergency_contact_last_name: '',
        emergency_contact_extension_name: '',
        emergency_contact_number: '',
    });

    // Multi-select, time/date filter, and sorting state
    const [selectedFarmerIds, setSelectedFarmerIds] = useState<number[]>([]);
    const [periodFilter, setPeriodFilter] = useState<'all' | 'today' | '7d' | '30d' | 'this_month' | 'this_year' | 'custom'>('all');
    const [customDateFrom, setCustomDateFrom] = useState('');
    const [customDateTo, setCustomDateTo] = useState('');
    const [isDateFilterModalOpen, setIsDateFilterModalOpen] = useState(false);
    const [draftDateFrom, setDraftDateFrom] = useState('');
    const [draftDateTo, setDraftDateTo] = useState('');
    const [sortPreset, setSortPreset] = useState<string>('last_name_asc');
    const [bulkDeleting, setBulkDeleting] = useState(false);

    const toggleSelectFarmer = (id: number) => {
        setSelectedFarmerIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    // Filter and sort farmers
    const filteredFarmers = useMemo(() => {
        let result = [...farmers];

        // Search filter
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter(
                (farmer) =>
                    farmer.first_name.toLowerCase().includes(term) ||
                    farmer.last_name.toLowerCase().includes(term) ||
                    farmer.middle_name?.toLowerCase().includes(term) ||
                    farmer.lfid?.toLowerCase().includes(term) ||
                    farmer.rsbsa_number?.toLowerCase().includes(term) ||
                    farmer.contact_number?.includes(term),
            );
        }

        // Date Range Filter (From Date -> To Date)
        if (customDateFrom || customDateTo) {
            const startDate = customDateFrom ? new Date(`${customDateFrom}T00:00:00`) : null;
            const endDate = customDateTo ? new Date(`${customDateTo}T23:59:59`) : null;

            result = result.filter((farmer) => {
                if (!farmer.created_at) return false;
                const d = new Date(farmer.created_at);
                if (isNaN(d.getTime())) return false;
                if (startDate && d < startDate) return false;
                if (endDate && d > endDate) return false;
                return true;
            });
        }

        // Sorting
        result.sort((a, b) => {
            if (sortPreset === 'created_desc') {
                return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            }
            if (sortPreset === 'created_asc') {
                return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
            }
            if (sortPreset === 'lfid_asc') {
                return (a.lfid || '').localeCompare(b.lfid || '');
            }
            if (sortPreset === 'rsbsa_asc') {
                return (a.rsbsa_number || '').localeCompare(b.rsbsa_number || '');
            }

            let aValue: any = a[sortField];
            let bValue: any = b[sortField];

            if (sortField === 'last_name' || sortField === 'first_name') {
                aValue = (aValue || '').toLowerCase();
                bValue = (bValue || '').toLowerCase();
            } else if (sortField === 'rsbsa_number') {
                aValue = aValue || '';
                bValue = bValue || '';
            }

            if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

        return result;
    }, [farmers, searchTerm, periodFilter, customDateFrom, customDateTo, sortPreset, sortField, sortOrder]);

    const allFilteredSelected =
        filteredFarmers.length > 0 && filteredFarmers.every((f) => selectedFarmerIds.includes(f.id));

    const toggleSelectAllFiltered = () => {
        if (allFilteredSelected) {
            const filteredIdSet = new Set(filteredFarmers.map((f) => f.id));
            setSelectedFarmerIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
        } else {
            const merged = new Set([...selectedFarmerIds, ...filteredFarmers.map((f) => f.id)]);
            setSelectedFarmerIds(Array.from(merged));
        }
    };

    const handleBulkExportCsv = () => {
        const target =
            selectedFarmerIds.length > 0
                ? farmers.filter((f) => selectedFarmerIds.includes(f.id))
                : filteredFarmers;
        const headers = ['LFID', 'Last Name', 'First Name', 'Middle Name', 'Sex', 'RSBSA', 'Contact', 'Status'];
        const rows = target.map((f) => [
            f.lfid || '',
            f.last_name,
            f.first_name,
            f.middle_name || '',
            f.sex,
            f.rsbsa_number || '',
            f.contact_number || '',
            f.registration_status || 'not registered',
        ]);
        exportToCsv(selectedFarmerIds.length > 0 ? 'selected-farmers' : 'farmers', headers, rows);
    };

    const handleBulkDelete = () => {
        if (selectedFarmerIds.length === 0) return;
        if (
            !confirm(
                `Are you sure you want to permanently delete ${selectedFarmerIds.length} selected farmer(s)? This action cannot be undone.`,
            )
        ) {
            return;
        }
        setBulkDeleting(true);
        router.post(
            '/admin/farmers/bulk-delete',
            { ids: selectedFarmerIds },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedFarmerIds([]),
                onFinish: () => setBulkDeleting(false),
            },
        );
    };

    // Pagination
    const totalPages = Math.ceil(filteredFarmers.length / itemsPerPage);
    const paginatedFarmers = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredFarmers.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredFarmers, currentPage, itemsPerPage]);

    // Reset to page 1 when filters change
    useMemo(() => {
        setCurrentPage(1);
    }, [searchTerm, sortField, sortOrder]);

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };

    const handleCreate = () => {
        // Validate farm name if farm parcels are provided
        if (formData.farm_parcels && formData.farm_parcels.length > 0 && (!formData.farm_name || formData.farm_name.trim() === '')) {
            alert('Please enter a farm name before adding farm parcels.');
            return;
        }

        router.post('/admin/farmers', formData, {
            preserveScroll: false,
            onSuccess: () => {
                setIsCreateModalOpen(false);
                resetForm();
            },
            onError: (errors) => {
                console.error('Create error:', errors);
            },
        });
    };

    const handleUpdate = () => {
        if (!selectedFarmer) return;

        // Validate farm name if farm parcels are provided
        if (formData.farm_parcels && formData.farm_parcels.length > 0 && (!formData.farm_name || formData.farm_name.trim() === '')) {
            alert('Please enter a farm name before adding farm parcels.');
            return;
        }

        router.post(`/admin/farmers/${selectedFarmer.id}`, { ...formData, _method: 'put' }, {
            forceFormData: true,
            preserveScroll: false,
            onSuccess: () => {
                setIsEditModalOpen(false);
                resetForm();
                setSelectedFarmer(null);
            },
            onError: (errors) => {
                console.error('Update error:', errors);
            },
        });
    };

    const handleDelete = () => {
        if (!selectedFarmer) return;

        router.delete(`/admin/farmers/${selectedFarmer.id}`, {
            preserveScroll: false,
            onSuccess: () => {
                setIsDeleteModalOpen(false);
                setSelectedFarmer(null);
            },
            onError: (errors) => {
                console.error('Delete error:', errors);
            },
        });
    };

    const openEditModal = (farmer: Farmer) => {
        setSelectedFarmer(farmer);
        
        const farmerFarms = farmer.farms || [];
        
        setFormData({
            rsbsa_number: farmer.rsbsa_number || '',
            first_name: farmer.first_name,
            last_name: farmer.last_name,
            middle_name: farmer.middle_name || '',
            extension_name: farmer.extension_name || '',
            sex: farmer.sex,
            birthdate: farmer.birthdate || '',
            picture_id: farmer.picture_id || '',
            
            // Enrollment
            enrollment_type: farmer.enrollment_type || 'new',
            enrollment_updated_at: farmer.enrollment_updated_at || '',
            
            // Contact
            contact_number: farmer.contact_number || '',
            landline_number: farmer.landline_number || '',
            
            // Civil Status & Spouse
            civil_status: farmer.civil_status || '',
            spouse_first_name: farmer.spouse_first_name || '',
            spouse_middle_name: farmer.spouse_middle_name || '',
            spouse_surname: farmer.spouse_surname || '',
            spouse_extension_name: farmer.spouse_extension_name || '',
            
            // Address
            house_lot_bldg_no_purok: farmer.house_lot_bldg_no_purok || '',
            street_sitio_subdv: farmer.street_sitio_subdv || '',
            barangay: farmer.barangay || '',
            municipality_city: farmer.municipality_city || '',
            province: farmer.province || '',
            region: farmer.region || '',
            
            // Birthplace & Religion
            place_of_birth_municipality: farmer.place_of_birth_municipality || '',
            place_of_birth_province: farmer.place_of_birth_province || '',
            place_of_birth_country: farmer.place_of_birth_country || 'Philippines',
            religion: farmer.religion || '',
            
            // Household
            is_household_head: farmer.is_household_head || false,
            household_head_first_name: farmer.household_head_first_name || '',
            household_head_middle_name: farmer.household_head_middle_name || '',
            household_head_surname: farmer.household_head_surname || '',
            household_head_extension_name: farmer.household_head_extension_name || '',
            relationship_to_household_head: farmer.relationship_to_household_head || '',
            no_living_household_members: farmer.no_living_household_members || 0,
            no_male_household_members: farmer.no_male_household_members || 0,
            no_female_household_members: farmer.no_female_household_members || 0,
            
            // Education
            highest_formal_education: farmer.highest_formal_education || '',
            
            // Special Fields
            is_pwd: farmer.is_pwd || false,
            is_4ps_beneficiary: farmer.is_4ps_beneficiary || false,
            is_ip: farmer.is_ip || false,
            ip_specify: farmer.ip_specify || '',
            
            // Government ID
            government_id_type: farmer.government_id_type || '',
            government_id_number: farmer.government_id_number || '',
            government_ids: [], // Initialize as empty array for new form
            
            // Farm Profile
            farm_name: farmer.farm_name || '',
            farm_parcels: [], // Initialize as empty array for new form
            
            // Emergency Contact
            emergency_contact_first_name: farmer.emergency_contact_first_name || '',
            emergency_contact_middle_name: farmer.emergency_contact_middle_name || '',
            emergency_contact_last_name: farmer.emergency_contact_last_name || '',
            emergency_contact_extension_name: farmer.emergency_contact_extension_name || '',
            emergency_contact_number: farmer.emergency_contact_number || '',
        });
        setIsEditModalOpen(true);
    };

    // Auto-open Edit Farmer modal when redirected from Farmer Profile (?edit=<id>)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const editId = params.get('edit');
        if (!editId) return;
        const target = farmers.find((f) => String(f.id) === editId);
        if (target) {
            openEditModal(target);
            params.delete('edit');
            const nextQuery = params.toString();
            const cleanUrl = window.location.pathname + (nextQuery ? `?${nextQuery}` : '');
            window.history.replaceState({}, '', cleanUrl);
        }
    }, [farmers]);

    const openDeleteModal = (farmer: Farmer) => {
        setSelectedFarmer(farmer);
        setIsDeleteModalOpen(true);
    };

    const resetForm = () => {
        setFormData({
            // Basic Info
            rsbsa_number: '',
            first_name: '',
            last_name: '',
            middle_name: '',
            extension_name: '',
            sex: 'Male',
            birthdate: '',
            picture_id: '',
            
            // Enrollment
            enrollment_type: 'new',
            enrollment_updated_at: '',
            
            // Contact
            contact_number: '',
            landline_number: '',
            
            // Civil Status & Spouse
            civil_status: '',
            spouse_first_name: '',
            spouse_middle_name: '',
            spouse_surname: '',
            spouse_extension_name: '',
            
            // Address
            house_lot_bldg_no_purok: '',
            street_sitio_subdv: '',
            barangay: '',
            municipality_city: '',
            province: '',
            region: '',
            
            // Birthplace & Religion
            place_of_birth_municipality: '',
            place_of_birth_province: '',
            place_of_birth_country: 'Philippines',
            religion: '',
            
            // Household
            is_household_head: false,
            household_head_first_name: '',
            household_head_middle_name: '',
            household_head_surname: '',
            household_head_extension_name: '',
            relationship_to_household_head: '',
            no_living_household_members: 0,
            no_male_household_members: 0,
            no_female_household_members: 0,
            
            // Education
            highest_formal_education: '',
            
            // Special Fields
            is_pwd: false,
            is_4ps_beneficiary: false,
            is_ip: false,
            ip_specify: '',
            
            // Government ID
            government_id_type: '',
            government_id_number: '',
            government_ids: [], // Initialize as empty array
            
            // Farm Profile
            farm_name: '',
            farm_parcels: [], // Initialize as empty array
            
            // Emergency Contact
            emergency_contact_first_name: '',
            emergency_contact_middle_name: '',
            emergency_contact_last_name: '',
            emergency_contact_extension_name: '',
            emergency_contact_number: '',
        });
        setSelectedFarmer(null);
    };

    // KPI counts
    const kpiCounts = useMemo(() => {
        const total = farmers.length;
        const verified = farmers.filter(f => f.registration_status === 'verified').length;
        const pending = farmers.filter(f => f.registration_status === 'for_submission' || f.registration_status === 'submitted_to_da').length;
        const rejected = farmers.filter(f => f.registration_status === 'rejected').length;
        return { total, verified, pending, rejected };
    }, [farmers]);

    const handleExportCsv = () => {
        const headers = ['LFID', 'Last Name', 'First Name', 'Middle Name', 'Sex', 'RSBSA', 'Contact', 'Status'];
        const rows = filteredFarmers.map(f => [
            f.lfid || '', f.last_name, f.first_name, f.middle_name || '', f.sex, f.rsbsa_number || '',
            f.contact_number || '', f.registration_status || 'not registered',
        ]);
        exportToCsv('farmers', headers, rows);
    };

    // Analytics date filter
    const [analyticsDateRange, setAnalyticsDateRange] = useState<DateRange | null>(null);
    const [isFormalReportOpen, setIsFormalReportOpen] = useState(false);
    const [formalReportTab, setFormalReportTab] = useState<'config' | 'history'>('config');
    const [propertiesFarmerId, setPropertiesFarmerId] = useState<number | null>(null);

    // Analytics computed from farmer data (filtered by date range)
    const farmerAnalytics = useMemo(() => {
        // Filter farmers by date range if set
        const filtered = analyticsDateRange
            ? farmers.filter(f => {
                const created = f.created_at ? f.created_at.substring(0, 10) : '';
                return created >= analyticsDateRange.start && created <= analyticsDateRange.end;
            })
            : farmers;

        const gender = filtered.reduce((acc, f) => {
            const key = f.sex || 'Unknown';
            const existing = acc.find(a => a.name === key);
            if (existing) existing.count++;
            else acc.push({ name: key, count: 1 });
            return acc;
        }, [] as { name: string; count: number }[]);

        const civilStatus = filtered.reduce((acc, f) => {
            const key = f.civil_status || 'Unknown';
            const existing = acc.find(a => a.name === key);
            if (existing) existing.count++;
            else acc.push({ name: key, count: 1 });
            return acc;
        }, [] as { name: string; count: number }[]);

        const p4ps = [
            { name: '4Ps Beneficiary', count: filtered.filter(f => f.is_4ps_beneficiary).length },
            { name: 'Non-Beneficiary', count: filtered.filter(f => !f.is_4ps_beneficiary).length },
        ];

        const ipStatus = [
            { name: 'Indigenous Peoples', count: filtered.filter(f => f.is_ip).length },
            { name: 'Non-IP', count: filtered.filter(f => !f.is_ip).length },
        ];

        const registrationStatus = [
            { name: 'Verified', count: filtered.filter(f => f.registration_status === 'verified').length },
            { name: 'For Submission', count: filtered.filter(f => f.registration_status === 'for_submission').length },
            { name: 'Submitted to DA', count: filtered.filter(f => f.registration_status === 'submitted_to_da').length },
            { name: 'Rejected', count: filtered.filter(f => f.registration_status === 'rejected').length },
        ].filter(d => d.count > 0);

        // Barangay distribution
        const barangayDist = filtered.reduce((acc, f) => {
            const key = f.barangay || 'Unknown';
            const existing = acc.find(a => a.name === key);
            if (existing) existing.count++;
            else acc.push({ name: key, count: 1 });
            return acc;
        }, [] as { name: string; count: number }[]).sort((a, b) => b.count - a.count);

        // Age distribution (approximate from birthdate)
        const now = new Date();
        const ageGroups = { '18-25': 0, '26-35': 0, '36-45': 0, '46-55': 0, '56-65': 0, '65+': 0 };
        filtered.forEach(f => {
            if (!f.birthdate) return;
            const age = Math.floor((now.getTime() - new Date(f.birthdate).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
            if (age <= 25) ageGroups['18-25']++;
            else if (age <= 35) ageGroups['26-35']++;
            else if (age <= 45) ageGroups['36-45']++;
            else if (age <= 55) ageGroups['46-55']++;
            else if (age <= 65) ageGroups['56-65']++;
            else ageGroups['65+']++;
        });
        const ageDistribution = Object.entries(ageGroups).map(([name, count]) => ({ name, count }));

        // Livelihood from household primary_livelihood
        const livelihoodDist = filtered.reduce((acc, f) => {
            const key = f.household?.primary_livelihood || 'Not specified';
            const existing = acc.find(a => a.name === key);
            if (existing) existing.count++;
            else acc.push({ name: key, count: 1 });
            return acc;
        }, [] as { name: string; count: number }[]).sort((a, b) => b.count - a.count);

        // Narrative
        const total = filtered.length;
        const verifiedCount = filtered.filter(f => f.registration_status === 'verified').length;
        const femaleCount = filtered.filter(f => f.sex === 'Female').length;
        const ipCount = filtered.filter(f => f.is_ip).length;
        const p4psCount = filtered.filter(f => f.is_4ps_beneficiary).length;
        const topBarangay = barangayDist[0];
        const topLivelihood = livelihoodDist[0];
        let narrative = `The farmer registry contains ${total.toLocaleString()} registered farmers. `;
        narrative += `${verifiedCount} farmers have been verified (${Math.round((verifiedCount / Math.max(total, 1)) * 100)}% verification rate). `;
        narrative += `${femaleCount} (${Math.round((femaleCount / Math.max(total, 1)) * 100)}%) are female. `;
        if (ipCount > 0) narrative += `${ipCount} belong to indigenous peoples communities. `;
        if (p4psCount > 0) narrative += `${p4psCount} are 4Ps beneficiaries. `;
        if (topBarangay) narrative += `The barangay with the most farmers is ${topBarangay.name} with ${topBarangay.count} registered. `;
        if (topLivelihood) narrative += `The predominant livelihood is ${topLivelihood.name}.`;

        return { gender, civilStatus, p4ps, ipStatus, registrationStatus, barangayDist, ageDistribution, livelihoodDist, narrative, filteredCount: filtered.length };
    }, [farmers, analyticsDateRange]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Farmers" />
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <Users className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-2xl">
                                        Farmers Registry
                                    </h1>
                                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                        {kpiCounts.total.toLocaleString()} Registered
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Manage farmer profiles, RSBSA enrollment records, audit history, and formal reports.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <ExportButtons onExportCsv={handleExportCsv} onExportPdf={exportToPdf} />
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('history');
                                    setIsFormalReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg"
                            >
                                <History className="h-4 w-4" />
                                <span className="hidden sm:inline">Audit History</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('config');
                                    setIsFormalReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                            >
                                <FileText className="h-4 w-4" />
                                Formal Report
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => setIsCreateModalOpen(true)}
                                className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs"
                            >
                                <Plus className="h-4 w-4" />
                                Add Farmer
                            </Button>
                        </div>
                    </div>

                    {/* Compact Bento KPI Strip */}
                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Farmers</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{kpiCounts.total.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Users className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Verified</p>
                                <div className="mt-1 flex items-baseline gap-2">
                                    <p className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                        {kpiCounts.verified.toLocaleString()}
                                    </p>
                                    <span className="text-[11px] font-medium text-muted-foreground">
                                        ({Math.round((kpiCounts.verified / Math.max(kpiCounts.total, 1)) * 100)}%)
                                    </span>
                                </div>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <UserCheck className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Pending Review</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                                    {kpiCounts.pending.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Clock className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Rejected</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                    {kpiCounts.rejected.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                <UserX className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>

                <FarmersReportModal
                    open={isFormalReportOpen}
                    onOpenChange={setIsFormalReportOpen}
                    defaultTab={formalReportTab}
                    selectedIds={selectedFarmerIds}
                />

                <RecordPropertiesModal
                    type="farmer"
                    recordId={propertiesFarmerId}
                    open={propertiesFarmerId !== null}
                    onOpenChange={(open) => {
                        if (!open) setPropertiesFarmerId(null);
                    }}
                />

                {/* Tabs */}
                <Tabs defaultValue="farmers" className="flex flex-col gap-5">
                    <TabsList className="h-auto w-fit gap-1 rounded-xl border border-border/80 bg-muted/40 p-1">
                        <TabsTrigger
                            value="farmers"
                            className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs"
                        >
                            <Users className="h-4 w-4" />
                            Farmers Directory
                            <span className="rounded-full bg-background/20 px-1.5 py-0.5 text-[10px]">
                                {filteredFarmers.length}
                            </span>
                        </TabsTrigger>
                        <TabsTrigger
                            value="analytics"
                            className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs"
                        >
                            <BarChart3 className="h-4 w-4" />
                            Reports & Analytics
                        </TabsTrigger>
                    </TabsList>

                    {/* Farmers Tab */}
                    <TabsContent value="farmers" className="flex flex-col gap-5">
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    {/* Unified Filter & View Toolbar */}
                    <div className="space-y-3 border-b border-border/70 bg-muted/20 p-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-1 flex-wrap items-center gap-2">
                                <div className="relative min-w-[230px] max-w-sm flex-1">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        placeholder="Search name, LFID, RSBSA, barangay..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="h-9 rounded-lg bg-background pl-9 text-xs"
                                    />
                                </div>

                                {/* Date Range Filter Button -> Opens Small Modal Form */}
                                <Button
                                    type="button"
                                    variant={customDateFrom || customDateTo ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => {
                                        setDraftDateFrom(customDateFrom);
                                        setDraftDateTo(customDateTo);
                                        setIsDateFilterModalOpen(true);
                                    }}
                                    className="h-9 gap-1.5 rounded-lg text-xs"
                                >
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span>
                                        {customDateFrom || customDateTo
                                            ? `${customDateFrom || '...'} → ${customDateTo || '...'}`
                                            : 'Date Range'}
                                    </span>
                                </Button>

                                {/* Small Date Range Modal Form */}
                                <Dialog open={isDateFilterModalOpen} onOpenChange={setIsDateFilterModalOpen}>
                                    <DialogContent className="sm:max-w-sm">
                                        <DialogHeader>
                                            <DialogTitle className="flex items-center gap-2 text-base">
                                                <Calendar className="h-4 w-4 text-primary" />
                                                Filter by Date Range
                                            </DialogTitle>
                                            <DialogDescription className="text-xs">
                                                Show farmers registered from the start date to the end date.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="grid gap-3 py-2">
                                            <div className="grid gap-1.5">
                                                <Label htmlFor="filter-date-from" className="text-xs font-semibold">
                                                    From Date
                                                </Label>
                                                <Input
                                                    id="filter-date-from"
                                                    type="date"
                                                    value={draftDateFrom}
                                                    onChange={(e) => setDraftDateFrom(e.target.value)}
                                                    className="h-9 text-xs"
                                                />
                                            </div>
                                            <div className="grid gap-1.5">
                                                <Label htmlFor="filter-date-to" className="text-xs font-semibold">
                                                    To Date
                                                </Label>
                                                <Input
                                                    id="filter-date-to"
                                                    type="date"
                                                    value={draftDateTo}
                                                    onChange={(e) => setDraftDateTo(e.target.value)}
                                                    className="h-9 text-xs"
                                                />
                                            </div>
                                        </div>
                                        <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="text-xs text-muted-foreground"
                                                onClick={() => {
                                                    setDraftDateFrom('');
                                                    setDraftDateTo('');
                                                    setCustomDateFrom('');
                                                    setCustomDateTo('');
                                                    setIsDateFilterModalOpen(false);
                                                }}
                                            >
                                                Clear
                                            </Button>
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-xs"
                                                    onClick={() => setIsDateFilterModalOpen(false)}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    className="text-xs"
                                                    onClick={() => {
                                                        setCustomDateFrom(draftDateFrom);
                                                        setCustomDateTo(draftDateTo);
                                                        setIsDateFilterModalOpen(false);
                                                    }}
                                                >
                                                    Apply Range
                                                </Button>
                                            </div>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>

                                {/* Sorting Selector */}
                                <Select
                                    value={sortPreset}
                                    onValueChange={(v) => {
                                        setSortPreset(v);
                                        if (v === 'last_name_asc') {
                                            setSortField('last_name');
                                            setSortOrder('asc');
                                        } else if (v === 'last_name_desc') {
                                            setSortField('last_name');
                                            setSortOrder('desc');
                                        }
                                    }}
                                >
                                    <SelectTrigger className="h-9 w-[155px] rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="Sort by" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="last_name_asc">Name (A–Z)</SelectItem>
                                        <SelectItem value="last_name_desc">Name (Z–A)</SelectItem>
                                        <SelectItem value="created_desc">Newest First</SelectItem>
                                        <SelectItem value="created_asc">Oldest First</SelectItem>
                                        <SelectItem value="lfid_asc">LFID (A–Z)</SelectItem>
                                        <SelectItem value="rsbsa_asc">RSBSA #</SelectItem>
                                    </SelectContent>
                                </Select>

                                {/* Select All (Filtered) Checkbox */}
                                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted/50">
                                    <Checkbox
                                        checked={allFilteredSelected}
                                        onCheckedChange={toggleSelectAllFiltered}
                                    />
                                    <span>Select All ({filteredFarmers.length})</span>
                                </label>
                            </div>

                            {/* Segmented Grid / List View Switcher */}
                            <div className="inline-flex w-fit items-center rounded-lg border border-border bg-background p-0.5">
                                <button
                                    type="button"
                                    onClick={() => { setViewMode('card'); setCurrentPage(1); localStorage.setItem('farmerViewMode', 'card'); }}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                        viewMode === 'card'
                                            ? 'bg-primary text-primary-foreground shadow-2xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                    aria-label="Grid View"
                                >
                                    <LayoutGrid className="h-3.5 w-3.5" />
                                    <span>Grid</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setViewMode('list'); setCurrentPage(1); localStorage.setItem('farmerViewMode', 'list'); }}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                        viewMode === 'list'
                                            ? 'bg-primary text-primary-foreground shadow-2xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                    aria-label="List View"
                                >
                                    <List className="h-3.5 w-3.5" />
                                    <span>List</span>
                                </button>
                            </div>
                        </div>

                        {/* Bulk Actions Bar when 1+ farmers are selected */}
                        {selectedFarmerIds.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs">
                                <div className="flex items-center gap-2 font-semibold text-foreground">
                                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                                        {selectedFarmerIds.length}
                                    </span>
                                    <span>farmer{selectedFarmerIds.length === 1 ? '' : 's'} selected</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        size="sm"
                                        onClick={() => {
                                            setFormalReportTab('config');
                                            setIsFormalReportOpen(true);
                                        }}
                                        className="h-8 gap-1.5 rounded-lg text-xs"
                                    >
                                        <FileText className="h-3.5 w-3.5" />
                                        Download Report ({selectedFarmerIds.length})
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={handleBulkExportCsv}
                                        className="h-8 rounded-lg bg-background text-xs"
                                    >
                                        Export CSV
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        disabled={bulkDeleting}
                                        onClick={handleBulkDelete}
                                        className="h-8 gap-1.5 rounded-lg text-xs"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        {bulkDeleting ? 'Deleting...' : `Delete (${selectedFarmerIds.length})`}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setSelectedFarmerIds([])}
                                        className="h-8 rounded-lg text-xs"
                                    >
                                        Clear
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>

                        {/* Card View (Grid Mode — 12 per page, Card-as-Checkbox) */}
                        {viewMode === 'card' && (
                            paginatedFarmers.length === 0 ? (
                                <div className="flex flex-col items-center justify-center p-12 text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                        <Users className="h-6 w-6" />
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold text-foreground">No farmers found</h3>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Try adjusting your search or date range, or register a new farmer.
                                    </p>
                                    <Button size="sm" className="mt-4 gap-1.5" onClick={() => setIsCreateModalOpen(true)}>
                                        <Plus className="h-3.5 w-3.5" />
                                        Add Farmer
                                    </Button>
                                </div>
                            ) : (
                            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {paginatedFarmers.map((farmer) => {
                                    const isSelected = selectedFarmerIds.includes(farmer.id);
                                    const statusStyle =
                                        farmer.registration_status === 'verified'
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                            : farmer.registration_status === 'rejected'
                                              ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                                              : farmer.registration_status === 'for_submission' || farmer.registration_status === 'submitted_to_da'
                                                ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                                : 'border-border bg-muted/60 text-muted-foreground';

                                    return (
                                        <div
                                            key={farmer.lfid || farmer.id}
                                            role="checkbox"
                                            aria-checked={isSelected}
                                            onClick={() => toggleSelectFarmer(farmer.id)}
                                            className={`group relative flex cursor-pointer select-none flex-col justify-between overflow-hidden rounded-2xl border bg-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${
                                                isSelected
                                                    ? 'border-2 border-primary bg-primary/10 ring-2 ring-primary/25 shadow-sm dark:bg-primary/15'
                                                    : 'border-border/80 hover:border-primary/40'
                                            }`}
                                        >
                                            {isSelected && (
                                                <div className="pointer-events-none absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-xs">
                                                    <Check className="h-2.5 w-2.5" />
                                                    Selected
                                                </div>
                                            )}

                                            <div className="p-4">
                                                {/* Card Header: Avatar + Name + Ellipsis Menu */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                                                            {farmer.picture_id ? (
                                                                <img
                                                                    src={farmer.picture_id}
                                                                    alt={`${farmer.first_name} ${farmer.last_name}`}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full w-full items-center justify-center bg-primary/5 text-primary/60">
                                                                    <User className="h-6 w-6" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <h3 className="truncate text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                                                                {farmer.last_name}, {farmer.first_name}
                                                            </h3>
                                                            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                                                                {farmer.lfid || 'No LFID'}
                                                            </p>
                                                            <span className={`mt-1.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusStyle}`}>
                                                                {farmer.registration_status?.replace(/_/g, ' ') || 'not registered'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className={`h-7 w-7 shrink-0 rounded-lg p-0 text-muted-foreground hover:text-foreground ${isSelected ? 'mt-5' : ''}`}
                                                            >
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.get(`/admin/farmers/${farmer.id}`); }}>
                                                                <User className="mr-2 h-4 w-4" />
                                                                View Profile
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setPropertiesFarmerId(farmer.id); }}>
                                                                <Info className="mr-2 h-4 w-4" />
                                                                Properties
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEditModal(farmer); }}>
                                                                <Pencil className="mr-2 h-4 w-4" />
                                                                Edit
                                                            </DropdownMenuItem>
                                                            {farmer.lfid && (
                                                                <DropdownMenuItem
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setSelectedFarmer(farmer);
                                                                        setIsQrModalOpen(true);
                                                                    }}
                                                                >
                                                                    <QrCode className="mr-2 h-4 w-4" />
                                                                    View QR Code
                                                                </DropdownMenuItem>
                                                            )}
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={(e) => { e.stopPropagation(); openDeleteModal(farmer); }}
                                                                className="text-destructive focus:text-destructive"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>

                                                {/* Structured Details Grid */}
                                                <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-3 text-xs">
                                                    <div className="min-w-0">
                                                        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">RSBSA No.</span>
                                                        <p className="mt-0.5 truncate font-semibold text-foreground">{farmer.rsbsa_number || '—'}</p>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Sex</span>
                                                        <p className="mt-0.5 truncate font-semibold text-foreground">{farmer.sex || '—'}</p>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            <MapPin className="h-2.5 w-2.5" /> Barangay
                                                        </span>
                                                        <p className="mt-0.5 truncate font-medium text-foreground">{farmer.barangay || '—'}</p>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            <Phone className="h-2.5 w-2.5" /> Contact
                                                        </span>
                                                        <p className="mt-0.5 truncate font-medium text-foreground">{farmer.contact_number || '—'}</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Card Action Footer */}
                                            <div className="flex items-center gap-1.5 border-t border-border/60 bg-muted/15 px-3 py-3">
                                                <Button
                                                    size="sm"
                                                    variant="default"
                                                    className="h-8 min-w-0 flex-1 gap-1 rounded-lg px-2.5 text-xs font-semibold"
                                                    onClick={(e) => { e.stopPropagation(); router.get(`/admin/farmers/${farmer.id}`); }}
                                                >
                                                    <User className="h-3.5 w-3.5 shrink-0" />
                                                    <span className="truncate">View</span>
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 shrink-0 gap-1 rounded-lg bg-background px-2 text-xs"
                                                    onClick={(e) => { e.stopPropagation(); openEditModal(farmer); }}
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 w-8 shrink-0 rounded-lg bg-background p-0"
                                                    title="Download RSBSA Digital Form (PDF)"
                                                    aria-label="Download RSBSA Digital Form"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        window.open(`/admin/farmers/${farmer.id}/rsbsa-form/print`, '_blank');
                                                    }}
                                                >
                                                    <Download className="h-3.5 w-3.5 text-primary" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 w-8 shrink-0 rounded-lg bg-background p-0"
                                                    title="View QR Code"
                                                    aria-label="View QR Code"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (farmer.lfid) {
                                                            setSelectedFarmer(farmer);
                                                            setIsQrModalOpen(true);
                                                        }
                                                    }}
                                                >
                                                    <QrCode className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            )
                        )}

                        {/* Table View (List Mode — 10 per page) */}
                        {viewMode === 'list' && (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                                        <TableHead className="w-11 pl-4">
                                            <Checkbox
                                                checked={allFilteredSelected}
                                                onCheckedChange={toggleSelectAllFiltered}
                                                aria-label="Select all farmers"
                                            />
                                        </TableHead>
                                        <TableHead>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleSort('last_name')}
                                                className="-ml-3 h-8 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                                            >
                                                Farmer
                                                <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
                                            </Button>
                                        </TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            RSBSA No.
                                        </TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Barangay
                                        </TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Contact
                                        </TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Sex
                                        </TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Status
                                        </TableHead>
                                        <TableHead className="pr-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedFarmers.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="h-36 text-center">
                                                <div className="flex flex-col items-center justify-center">
                                                    <Users className="h-7 w-7 text-muted-foreground/50" />
                                                    <p className="mt-2 text-sm font-semibold text-foreground">No farmers found</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Try adjusting your filters or click "Add Farmer" to register one.
                                                    </p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedFarmers.map((farmer) => {
                                            const isSelected = selectedFarmerIds.includes(farmer.id);
                                            const statusStyle =
                                                farmer.registration_status === 'verified'
                                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                                    : farmer.registration_status === 'rejected'
                                                      ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                                                      : farmer.registration_status === 'for_submission' || farmer.registration_status === 'submitted_to_da'
                                                        ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                                        : 'border-border bg-muted/60 text-muted-foreground';

                                            return (
                                                <TableRow
                                                    key={farmer.id}
                                                    className={`group cursor-pointer transition-colors hover:bg-muted/40 ${
                                                        isSelected ? 'bg-primary/10 hover:bg-primary/15' : ''
                                                    }`}
                                                    onClick={() => router.visit(`/admin/farmers/${farmer.id}`)}
                                                >
                                                    <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                                                        <Checkbox
                                                            checked={isSelected}
                                                            onCheckedChange={() => toggleSelectFarmer(farmer.id)}
                                                            aria-label={`Select ${farmer.first_name} ${farmer.last_name}`}
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                                                                {farmer.picture_id ? (
                                                                    <img
                                                                        src={farmer.picture_id}
                                                                        alt={`${farmer.first_name} ${farmer.last_name}`}
                                                                        className="h-full w-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <User className="h-4 w-4 text-muted-foreground" />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                                                                    {farmer.last_name}, {farmer.first_name} {farmer.middle_name || ''}
                                                                </p>
                                                                <p className="truncate font-mono text-[11px] text-muted-foreground">
                                                                    {farmer.lfid || 'No LFID'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-mono text-xs font-medium">
                                                        {farmer.rsbsa_number || '—'}
                                                    </TableCell>
                                                    <TableCell className="text-xs text-muted-foreground">
                                                        {farmer.barangay || '—'}
                                                    </TableCell>
                                                    <TableCell className="text-xs text-muted-foreground">
                                                        {farmer.contact_number || '—'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="rounded-full text-[11px] font-medium">
                                                            {farmer.sex || '—'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusStyle}`}>
                                                            {farmer.registration_status?.replace(/_/g, ' ') || 'not registered'}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                        <div className="inline-flex items-center justify-end gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                                                                onClick={() => router.visit(`/admin/farmers/${farmer.id}`)}
                                                            >
                                                                View
                                                            </Button>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="sm" className="h-8 w-8 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground">
                                                                        <MoreVertical className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem onClick={() => router.visit(`/admin/farmers/${farmer.id}`)}>
                                                                        <User className="mr-2 h-4 w-4" />
                                                                        <span>View Profile</span>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => window.open(`/admin/farmers/${farmer.id}/rsbsa-form/print`, '_blank')}>
                                                                        <Download className="mr-2 h-4 w-4 text-primary" />
                                                                        <span>Download RSBSA Form (PDF)</span>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => setPropertiesFarmerId(farmer.id)}>
                                                                        <Info className="mr-2 h-4 w-4" />
                                                                        <span>Properties</span>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => openEditModal(farmer)}>
                                                                        <Pencil className="mr-2 h-4 w-4" />
                                                                        <span>Edit</span>
                                                                    </DropdownMenuItem>
                                                                    {farmer.lfid && (
                                                                        <DropdownMenuItem onClick={() => {
                                                                            setSelectedFarmer(farmer);
                                                                            setIsQrModalOpen(true);
                                                                        }}>
                                                                            <QrCode className="mr-2 h-4 w-4" />
                                                                            <span>View QR</span>
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem
                                                                        onClick={() => openDeleteModal(farmer)}
                                                                        className="text-destructive focus:text-destructive"
                                                                    >
                                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                                        <span>Delete</span>
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                        )}

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="border-t p-4">
                            <Pagination
                                currentPage={currentPage}
                                lastPage={totalPages}
                                total={filteredFarmers.length}
                                perPage={itemsPerPage}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    )}
                </div>
                    </TabsContent>

                    {/* Reports & Analytics Tab */}
                    <TabsContent value="analytics" className="flex flex-col gap-5">
                        {/* Analytics Date Filter */}
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">
                                {analyticsDateRange
                                    ? `Showing ${farmerAnalytics.filteredCount} of ${farmers.length} farmers in selected period`
                                    : `Showing all ${farmers.length} farmers`}
                            </p>
                            <DashboardDateFilter
                                dateRange={analyticsDateRange}
                                onApply={setAnalyticsDateRange}
                            />
                        </div>
                        <NarrativeCard
                            narrative={farmerAnalytics.narrative}
                            highlights={[
                                { text: 'total', value: farmerAnalytics.filteredCount.toLocaleString() },
                                { text: 'verified', value: farmers.filter(f => f.registration_status === 'verified').length.toString() },
                            ]}
                        />
                        <div className="glass-card rounded-2xl p-6">
                            <h2 className="mb-4 text-lg font-semibold">Demographics Overview</h2>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <BarChart data={farmerAnalytics.livelihoodDist} title="Main Livelihood" />
                                <PieChart data={farmerAnalytics.gender} title="Gender Distribution" />
                                <PieChart data={farmerAnalytics.civilStatus} title="Civil Status" />
                                <PieChart data={farmerAnalytics.p4ps} title="4Ps Beneficiaries" />
                                <PieChart data={farmerAnalytics.ipStatus} title="IP vs Non-IP" />
                                <BarChart data={farmerAnalytics.ageDistribution} title="Age Distribution" />
                            </div>
                        </div>
                        <div className="glass-card rounded-2xl p-6">
                            <h2 className="mb-4 text-lg font-semibold">Registration & Location</h2>
                            <div className="grid gap-4 md:grid-cols-2">
                                <BarChart data={farmerAnalytics.registrationStatus} title="Registration Status" />
                                <BarChart data={farmerAnalytics.barangayDist.slice(0, 10)} title="Top 10 Barangays" />
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Create Modal */}
            <Dialog open={isCreateModalOpen} onOpenChange={(open) => { setIsCreateModalOpen(open); if (!open) resetForm(); }}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create Farmer</DialogTitle>
                        <DialogDescription>
                            Add a new farmer to the registry. Fill in the details below.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <ComprehensiveFarmerForm 
                            formData={formData} 
                            setFormData={setFormData} 
                            mode="create"
                            existingFarms={[]}
                            categories={categories}
                            commodities={commodities}
                            varieties={varieties}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreate}>
                            Create Farmer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Modal */}
            <Dialog open={isEditModalOpen} onOpenChange={(open) => { setIsEditModalOpen(open); if (!open) resetForm(); }}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit Farmer</DialogTitle>
                        <DialogDescription>
                            Update farmer information. Fill in the details below.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <ComprehensiveFarmerForm 
                            formData={formData} 
                            setFormData={setFormData} 
                            mode="edit"
                            existingFarms={selectedFarmer?.farms || []}
                            categories={categories}
                            commodities={commodities}
                            varieties={varieties}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleUpdate}>
                            Update Farmer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Farmer</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete "{selectedFarmer?.first_name} {selectedFarmer?.last_name}"? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* QR Code Modal */}
            <Dialog open={isQrModalOpen} onOpenChange={setIsQrModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <QrCode className="h-5 w-5" />
                            Farmer QR Code
                        </DialogTitle>
                        <DialogDescription>
                            Scan this QR code to view the farmer's public profile
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col items-center gap-4 py-6">
                        {selectedFarmer?.lfid && (
                            <>
                                <div className="bg-white p-6 rounded-lg border-2 border-muted shadow-sm">
                                    <QRCodeSVG 
                                        value={`${window.location.origin}/farmer/profile/${selectedFarmer.lfid}`}
                                        size={256}
                                        level="H"
                                    />
                                </div>
                                <div className="text-center space-y-2">
                                    <p className="font-semibold text-lg">
                                        {selectedFarmer.first_name} {selectedFarmer.last_name}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        LFID: {selectedFarmer.lfid}
                                    </p>
                                    {selectedFarmer.rsbsa_number && (
                                        <p className="text-sm text-muted-foreground">
                                            RSBSA: {selectedFarmer.rsbsa_number}
                                        </p>
                                    )}
                                </div>
                                <Button 
                                    variant="outline" 
                                    className="w-full"
                                    onClick={() => {
                                        const url = `${window.location.origin}/farmer/profile/${selectedFarmer.lfid}`;
                                        window.open(url, '_blank');
                                    }}
                                >
                                    <QrCode className="h-4 w-4 mr-2" />
                                    Open Public Profile
                                </Button>
                            </>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
