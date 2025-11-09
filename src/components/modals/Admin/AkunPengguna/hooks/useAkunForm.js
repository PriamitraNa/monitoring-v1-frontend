import { useState, useRef, useCallback } from 'react';
import { AkunPenggunaService } from '../../../../../services/Admin/akun-pengguna/AkunPenggunaService';

export const useAkunForm = () => {
    // State untuk multiple form akun
    const [akunForms, setAkunForms] = useState([
        {
            id: 1,
            role: '',
            nama: '',
            username: '',
            // Role-specific fields
            selectedGuru: null, // untuk guru
            selectedOrtu: null, // untuk ortu
            selectedAnak: null // untuk ortu
        }
    ]);
    
    // Counter untuk ID form
    const [nextId, setNextId] = useState(2);
    
    // State untuk validation
    const [validationState, setValidationState] = useState({});
    
    // State untuk master data
    const [guruList, setGuruList] = useState([]);
    const [ortuList, setOrtuList] = useState([]);
    const [anakList, setAnakList] = useState({}); // { ortuId: [anakList] }
    
    // State untuk dropdowns
    const [showDropdowns, setShowDropdowns] = useState({});
    const [searchQueries, setSearchQueries] = useState({});
    
    // Refs untuk debouncing
    const debounceTimers = useRef({});
    const validateTimersRef = useRef({});

    // Load master data
    const loadMasterData = useCallback(async () => {
        try {
            const guruResponse = await AkunPenggunaService.getAvailableGuru({
                search: '',
                limit: 50
            });
            setGuruList(guruResponse.data.guru || []);

            const ortuResponse = await AkunPenggunaService.getAvailableOrtu({
                search: '',
                limit: 50
            });
            setOrtuList(ortuResponse.data.ortu || []);
        } catch (error) {
            console.error('Error loading master data:', error);
        }
    }, [setGuruList, setOrtuList]);

    // Add new form
    const handleAddForm = useCallback(() => {
        const newForm = {
            id: nextId,
            role: '',
            nama: '',
            username: '',
            selectedGuru: null,
            selectedOrtu: null,
            selectedAnak: null
        };
        
        setAkunForms(prev => [...prev, newForm]);
        setNextId(prev => prev + 1);
    }, [nextId, setAkunForms, setNextId]);

    // Remove form
    const handleRemoveForm = useCallback((formId) => {
        setAkunForms(prev => prev.filter(form => form.id !== formId));
        
        // Clean up validation state
        const keysToRemove = Object.keys(validationState).filter(key => key.startsWith(`${formId}_`));
        setValidationState(prev => {
            const newState = { ...prev };
            keysToRemove.forEach(key => delete newState[key]);
            return newState;
        });
        
        // Update form IDs
        setAkunForms(prev => {
            const newForms = prev.map((form, index) => ({
                ...form,
                id: index + 1
            }));
            return newForms;
        });
        
        // Update validation state keys
        setValidationState(prev => {
            const newState = {};
            Object.keys(prev).forEach(key => {
                const [formIdStr, field] = key.split('_');
                const formIdNum = parseInt(formIdStr);
                if (formIdNum > formId) {
                    const newFormId = formIdNum - 1;
                    newState[`${newFormId}_${field}`] = prev[key];
                } else if (formIdNum < formId) {
                    newState[key] = prev[key];
                }
            });
            return newState;
        });
        
        // Update search queries keys
        setSearchQueries(prev => {
            const newState = {};
            Object.keys(prev).forEach(key => {
                const [formIdStr, field] = key.split('_');
                const formIdNum = parseInt(formIdStr);
                if (formIdNum > formId) {
                    const newFormId = formIdNum - 1;
                    newState[`${newFormId}_${field}`] = prev[key];
                } else if (formIdNum < formId) {
                    newState[key] = prev[key];
                }
            });
            return newState;
        });
    }, [setAkunForms, setValidationState, setSearchQueries, validationState]);

    // Handle form field changes
    const handleFormChange = useCallback((formId, field, value) => {
        setAkunForms(prev => prev.map(form => 
            form.id === formId ? { ...form, [field]: value } : form
        ));
        
        // Clear validation for this field
        const key = `${formId}_${field}`;
        setValidationState(prev => {
            const newState = { ...prev };
            delete newState[key];
            return newState;
        });
        
        // Handle role-specific logic
        const form = akunForms.find(f => f.id === formId);
        const role = form?.role;
        
        if (field === 'role' && value !== role) {
            // Clear role-specific fields when role changes
            setAkunForms(prev => prev.map(f => 
                f.id === formId ? { 
                    ...f, 
                    role: value,
                    nama: '',
                    username: '',
                    selectedGuru: null,
                    selectedOrtu: null,
                    selectedAnak: null
                } : f
            ));
        }
        
    }, [setAkunForms, setValidationState, akunForms]);

    // Handle role change
    const handleRoleChange = useCallback((formId, role) => {
        setAkunForms(prev => prev.map(form => 
            form.id === formId ? { 
                ...form, 
                role,
                nama: '',
                username: '',
                selectedGuru: null,
                selectedOrtu: null,
                selectedAnak: null
            } : form
        ));
        
        // Clear validation for this form
        const keysToRemove = Object.keys(validationState).filter(key => key.startsWith(`${formId}_`));
        setValidationState(prev => {
            const newState = { ...prev };
            keysToRemove.forEach(key => delete newState[key]);
            return newState;
        });
    }, [setAkunForms, setValidationState, validationState]);

    // Get filtered guru list for specific form (exclude already selected in other forms)
    const getFilteredGuruForForm = useCallback((formId) => {
        // Get all guru IDs that are selected in other forms
        const selectedInOtherForms = akunForms
            .filter(form => form.id !== formId && form.selectedGuru)
            .map(form => form.selectedGuru.id)
            .filter(id => id);
        
        // Filter guru list to exclude already selected ones
        return guruList.filter(guru => !selectedInOtherForms.includes(guru.id));
    }, [akunForms, guruList]);

    // Get filtered ortu list for specific form (exclude only if all children are selected)
    const getFilteredOrtuForForm = useCallback((formId) => {
        return ortuList.filter(ortu => {
            // Check if this ortu has any unselected children
            const hasUnselectedChildren = ortu.total_anak > ortu.akun_terbuat;
            
            // Count how many children of this ortu are already selected in other forms
            const selectedChildrenCount = akunForms
                .filter(form => form.id !== formId && form.selectedOrtu?.id === ortu.id && form.selectedAnak)
                .length;
            
            // Check if all children are already selected
            const allChildrenSelected = selectedChildrenCount >= ortu.total_anak;
            
            // Show ortu if it has unselected children AND not all children are selected
            return hasUnselectedChildren && !allChildrenSelected;
        });
    }, [akunForms, ortuList]);

    // Get filtered anak list for specific form and ortu (exclude already selected children)
    const getFilteredAnakForForm = useCallback((formId, ortuId) => {
        if (!ortuId) return [];
        
        // Get all anak IDs that are already selected for this ortu in other forms
        const selectedAnakIds = akunForms
            .filter(form => 
                form.id !== formId && 
                form.selectedOrtu?.id === ortuId && 
                form.selectedAnak
            )
            .map(form => form.selectedAnak.id)
            .filter(id => id);
        
        // Get anak data for this ortu from anakList
        const anakData = anakList[ortuId] || [];
        
        // Filter out already selected children
        return anakData.filter(anak => !selectedAnakIds.includes(anak.id));
    }, [akunForms, anakList]);

    return {
        // State
        akunForms,
        nextId,
        validationState,
        guruList,
        ortuList,
        anakList,
        showDropdowns,
        searchQueries,
        debounceTimers,
        validateTimersRef,
        
        // Setters
        setAkunForms,
        setValidationState,
        setGuruList,
        setOrtuList,
        setAnakList,
        setShowDropdowns,
        setSearchQueries,
        
        // Functions
        loadMasterData,
        handleAddForm,
        handleRemoveForm,
        handleFormChange,
        handleRoleChange,
        getFilteredGuruForForm,
        getFilteredOrtuForForm,
        getFilteredAnakForForm
    };
};
