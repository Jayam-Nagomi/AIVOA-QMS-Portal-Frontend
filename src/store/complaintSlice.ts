import { createSlice, type PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';

export interface ComplaintState {
  form: {
    complaint_source: string;
    customer_name: string;
    product_name: string;
    product_strength_grade: string;
    batch_lot_number: string;
    manufacturing_date: string;
    expiry_date: string;
    quantity_affected: string;
    complaint_type: string;
    complaint_date: string;
    detailed_description: string;
    initial_severity: string;
    priority: string;
    suggested_next_action: string;
    initial_risk_assessment: string;
  };
  backendConnected: boolean;
  extractionProgress: number;
  isExtracting: boolean;
  copilotChat: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  complaintList: any[];
  totalComplaints: number;
  currentComplaintId: number | null;
  loading: boolean;
  isTyping: boolean;
  error: string | null;
}

const initialFormState = {
  complaint_source: '',
  customer_name: '',
  product_name: '',
  product_strength_grade: '',
  batch_lot_number: '',
  manufacturing_date: '',
  expiry_date: '',
  quantity_affected: '',
  complaint_type: '',
  complaint_date: '',
  detailed_description: '',
  initial_severity: '',
  priority: '',
  suggested_next_action: '',
  initial_risk_assessment: '',
};

const initialState: ComplaintState = {
  form: { ...initialFormState },
  backendConnected: false,
  extractionProgress: 0,
  isExtracting: false,
  copilotChat: [
    {
      role: 'assistant',
      content: 'Upload a complaint document or paste text above. I will automatically extract the details and populate the form for you.'
    }
  ],
  complaintList: [],
  totalComplaints: 0,
  currentComplaintId: null,
  loading: false,
  isTyping: false,
  error: null,
};

// Async Thunks for Backend connection & actions
export const checkBackendHealth = createAsyncThunk(
  'complaint/checkHealth',
  async () => {
    try {
      const response = await fetch('/api/health');
      if (response.ok) {
        const data = await response.json();
        return data.status === 'healthy';
      }
      return false;
    } catch {
      return false;
    }
  }
);

export const extractComplaintData = createAsyncThunk(
  'complaint/extractData',
  async (text: string, { dispatch }) => {
    // Simulate gradual progress bar up to 90%
    dispatch(setExtractionProgress(10));
    const interval = setInterval(() => {
      dispatch(incrementProgress());
    }, 150);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      clearInterval(interval);
      if (!response.ok) {
        throw new Error('Failed to extract data');
      }
      const data = await response.json();
      dispatch(setExtractionProgress(100));
      return data;
    } catch (err: any) {
      clearInterval(interval);
      throw err;
    }
  }
);

export const saveComplaint = createAsyncThunk(
  'complaint/save',
  async (formData: any) => {
    const response = await fetch('/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    if (!response.ok) {
      throw new Error('Failed to save complaint');
    }
    return await response.json();
  }
);

export const sendChatMessage = createAsyncThunk(
  'complaint/sendChatMessage',
  async (messageContent: string, { getState }) => {
    const state = getState() as { complaint: ComplaintState };
    
    // Check if the optimistic message is already the last element in history
    let messages = state.complaint.copilotChat;
    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || lastMsg.content !== messageContent || lastMsg.role !== 'user') {
      messages = [...messages, { role: 'user', content: messageContent }];
    }
    
    const formDraft = state.complaint.form;

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, form_draft: formDraft }),
    });

    if (!response.ok) {
      throw new Error('Failed to send chat message');
    }
    return await response.json();
  }
);

export const fetchComplaints = createAsyncThunk(
  'complaint/fetchAll',
  async (params: { page: number; limit: number } | undefined) => {
    let url = '/api/complaints';
    if (params) {
      const { page, limit } = params;
      const skip = (page - 1) * limit;
      url = `/api/complaints?skip=${skip}&limit=${limit}`;
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch complaints');
    }
    return await response.json();
  }
);

export const fetchComplaintsCount = createAsyncThunk(
  'complaint/fetchCount',
  async () => {
    const response = await fetch('/api/complaints/count');
    if (!response.ok) {
      throw new Error('Failed to fetch complaints count');
    }
    const data = await response.json();
    return data.count as number;
  }
);

export const deleteComplaint = createAsyncThunk(
  'complaint/delete',
  async (complaintId: number) => {
    const response = await fetch(`/api/complaints/${complaintId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('Failed to delete complaint');
    }
    return complaintId;
  }
);

export const extractComplaintFromFile = createAsyncThunk(
  'complaint/extractFromFile',
  async (file: File, { dispatch }) => {
    // Simulate gradual progress bar up to 90%
    dispatch(setExtractionProgress(10));
    const interval = setInterval(() => {
      dispatch(incrementProgress());
    }, 150);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/extract-file', {
        method: 'POST',
        body: formData,
      });
      clearInterval(interval);
      if (!response.ok) {
        throw new Error('Failed to extract data from file');
      }
      const data = await response.json();
      dispatch(setExtractionProgress(100));
      return { data, fileName: file.name };
    } catch (err: any) {
      clearInterval(interval);
      throw err;
    }
  }
);

const complaintSlice = createSlice({
  name: 'complaint',
  initialState,
  reducers: {
    updateFormField(state, action: PayloadAction<{ field: keyof ComplaintState['form']; value: string }>) {
      state.form[action.payload.field] = action.payload.value;
    },
    resetForm(state) {
      state.form = { ...initialFormState };
      state.extractionProgress = 0;
      state.isExtracting = false;
      state.error = null;
    },
    setExtractionProgress(state, action: PayloadAction<number>) {
      state.extractionProgress = action.payload;
    },
    incrementProgress(state) {
      if (state.extractionProgress < 90) {
        state.extractionProgress += Math.floor(Math.random() * 15) + 5;
      }
    },
    addChatMessage(state, action: PayloadAction<{ role: 'user' | 'assistant'; content: string }>) {
      state.copilotChat.push(action.payload);
    },
    clearChat(state) {
      state.copilotChat = [initialState.copilotChat[0]];
    },
    setBackendConnected(state, action: PayloadAction<boolean>) {
      state.backendConnected = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      // Health check
      .addCase(checkBackendHealth.fulfilled, (state, action) => {
        state.backendConnected = action.payload;
      })
      .addCase(checkBackendHealth.rejected, (state) => {
        state.backendConnected = false;
      })
      // Data extraction
      .addCase(extractComplaintData.pending, (state) => {
        state.isExtracting = true;
        state.error = null;
      })
      .addCase(extractComplaintData.fulfilled, (state, action) => {
        state.isExtracting = false;
        const extracted = action.payload.extracted_data;
        // Map extracted fields, replacing empty ones with existing/defaults
        Object.keys(state.form).forEach((key) => {
          const val = extracted[key];
          if (val !== undefined && val !== null) {
            state.form[key as keyof ComplaintState['form']] = val;
          }
        });
        state.copilotChat.push({
          role: 'assistant',
          content: action.payload.explanation || 'I have extracted the fields and populated the form for you. Please verify and save.'
        });
      })
      .addCase(extractComplaintData.rejected, (state, action) => {
        state.isExtracting = false;
        state.extractionProgress = 0;
        state.error = action.error.message || 'Extraction failed';
        state.copilotChat.push({
          role: 'assistant',
          content: `Sorry, there was an error extracting details: ${action.error.message}`
        });
      })
      // Data extraction from file
      .addCase(extractComplaintFromFile.pending, (state) => {
        state.isExtracting = true;
        state.error = null;
      })
      .addCase(extractComplaintFromFile.fulfilled, (state, action) => {
        state.isExtracting = false;
        const extracted = action.payload.data.extracted_data;
        // Map extracted fields, replacing empty ones with existing/defaults
        Object.keys(state.form).forEach((key) => {
          const val = extracted[key];
          if (val !== undefined && val !== null) {
            state.form[key as keyof ComplaintState['form']] = val;
          }
        });
        state.copilotChat.push({
          role: 'user',
          content: `Uploaded document: ${action.payload.fileName}`
        });
        state.copilotChat.push({
          role: 'assistant',
          content: action.payload.data.explanation || 'I have extracted the fields and populated the form for you.'
        });
      })
      .addCase(extractComplaintFromFile.rejected, (state, action) => {
        state.isExtracting = false;
        state.extractionProgress = 0;
        state.error = action.error.message || 'Extraction failed';
        state.copilotChat.push({
          role: 'assistant',
          content: `Sorry, there was an error extracting details from document: ${action.error.message}`
        });
      })
      // Save complaint
      .addCase(saveComplaint.pending, (state) => {
        state.loading = true;
      })
      .addCase(saveComplaint.fulfilled, (state, action) => {
        state.loading = false;
        state.complaintList.push(action.payload);
        state.totalComplaints += 1;
        state.form = { ...initialFormState };
        state.extractionProgress = 0;
        state.copilotChat.push({
          role: 'assistant',
          content: `Complaint saved successfully with ID #${action.payload.id} and status: Pending Triage.`
        });
      })
      .addCase(saveComplaint.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to save complaint';
      })
      // Fetch complaints
      .addCase(fetchComplaints.fulfilled, (state, action) => {
        state.complaintList = action.payload;
      })
      // Fetch complaints count
      .addCase(fetchComplaintsCount.fulfilled, (state, action) => {
        state.totalComplaints = action.payload;
      })
      // Delete complaint
      .addCase(deleteComplaint.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteComplaint.fulfilled, (state, action) => {
        state.loading = false;
        state.complaintList = state.complaintList.filter(c => c.id !== action.payload);
        state.totalComplaints = Math.max(0, state.totalComplaints - 1);
      })
      .addCase(deleteComplaint.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to delete complaint';
      })
      // Send chat message
      .addCase(sendChatMessage.pending, (state, action) => {
        state.loading = true;
        state.isTyping = true;
        
        // Optimistically push user message
        const messageContent = action.meta.arg;
        if (messageContent) {
          state.copilotChat.push({ role: 'user', content: messageContent });
        }
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.isTyping = false;
        state.copilotChat = action.payload.messages;
        const draft = action.payload.form_draft;
        Object.keys(state.form).forEach((key) => {
          const val = draft[key];
          if (val !== undefined && val !== null) {
            state.form[key as keyof ComplaintState['form']] = val;
          }
        });
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.loading = false;
        state.isTyping = false;
        state.error = action.error.message || 'Failed to send message';
        state.copilotChat.push({
          role: 'assistant',
          content: `Failed to receive response from assistant: ${action.error.message}`
        });
      });
  },
});

export const {
  updateFormField,
  resetForm,
  setExtractionProgress,
  incrementProgress,
  addChatMessage,
  clearChat,
  setBackendConnected,
} = complaintSlice.actions;

export default complaintSlice.reducer;
