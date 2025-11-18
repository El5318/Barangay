const api = (action, payload={}, method='POST') => {
  const opts = { method };
  if (method === 'GET') {
    const params = new URLSearchParams({action, ...payload}).toString();
    return fetch('api.php?' + params).then(r=>r.json());
  } else {
    const fd = new FormData();
    fd.append('action', action);
    Object.entries(payload).forEach(([k,v])=>fd.append(k, v));
    opts.body = fd;
    return fetch('api.php', opts).then(r=>r.json());
  }
};


function updateActionButtonVisibility(view) {
    const residentBtn = document.getElementById('addResidentBtn');
    const familyBtn = document.getElementById('addFamilyBtn');
    
    if (view === 'residents') {
        residentBtn.style.display = ''; 
        familyBtn.style.display = 'none';
    } else {
        residentBtn.style.display = 'none';
        familyBtn.style.display = '';
    }
}

//tabs
const flashOverlay = document.querySelector('.content-flash-overlay');
let currentView = 'residents'; 

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    
    const runningTransition = flashOverlay.classList.contains('transition-center') || flashOverlay.classList.contains('exit-right') || flashOverlay.classList.contains('exit-left');
    if (runningTransition) return;
    
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');

    const nextView = btn.getAttribute('data-view');
    if (nextView === currentView) return; 

    const goingRight = (nextView === 'families');
    
    flashOverlay.classList.remove('exit-left', 'exit-right');

    if (goingRight) {
        flashOverlay.classList.add('start-left');
    } else {
        flashOverlay.classList.add('start-right');
    }
    
    void flashOverlay.offsetHeight; 
    
    flashOverlay.classList.remove('start-left', 'start-right'); 
    flashOverlay.classList.add('transition-center');
    
    setTimeout(() => {
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById('view-' + nextView).classList.add('active');
        
        if (nextView === 'families') loadFamilies(); else loadResidents();
        
        updateActionButtonVisibility(nextView);
        
        flashOverlay.classList.remove('transition-center');
        
        if (goingRight) {
            flashOverlay.classList.add('exit-right');
        } else {
            flashOverlay.classList.add('exit-left');
        }
        
        currentView = nextView;

    }, 350); 
    
    setTimeout(() => {
        flashOverlay.classList.remove('exit-left', 'exit-right');
    }, 750); 
  });
});

// modal
const residentModal = document.getElementById('residentModal');
const familyModal = document.getElementById('familyModal');
const membersModal = document.getElementById('membersModal'); 
const residentForm = document.getElementById('residentForm');
const familyForm = document.getElementById('familyForm');

// N/A and input
function toggleNAControl(field) {
    const selectEl = document.getElementById(field + '_select');
    const inputEl = document.getElementById(field);
    
    if (selectEl.value === 'input') {
        selectEl.style.display = 'none';
        inputEl.style.display = 'block';
        inputEl.focus();
        inputEl.removeAttribute('required');
    } else {
        selectEl.style.display = 'block';
        inputEl.style.display = 'none';
        inputEl.value = '';
        inputEl.removeAttribute('required');
    }
}

function openResidentModal(editData){
  document.getElementById('residentModalTitle').innerText = editData ? 'Edit Resident' : 'Add Resident';
  residentForm.reset();
  
  document.getElementById('person_id').value = ''; 
  document.getElementById('existing_family_id').value = ''; 

  document.getElementById('residentAction').value = editData ? 'updateResident' : 'createResident';
  document.getElementById('belongs').value = editData ? 'yes' : 'yes';
  toggleBelongs();
  loadFamiliesSelect();

  
  const fieldsToToggle = ['middle_name', 'contact_number'];
  fieldsToToggle.forEach(field => {
      document.getElementById(field + '_select').value = 'N/A';
      toggleNAControl(field); 
  });
  

  if (editData){
    const map = {
      person_id: editData.person_id,
      first_name: editData.first_name,
      last_name: editData.last_name,
      gender: editData.gender,
      date_of_birth: editData.date_of_birth,
      relationship_to_head: editData.relationship_to_head,
      occupation: editData.occupation,
      educational_attainment: editData.educational_attainment,
      civil_status: editData.civil_status,
      religion: editData.religion
    };
    Object.entries(map).forEach(([k,v]) => { const el=document.getElementById(k); if (el) el.value = v ?? ''; });
    document.getElementById('existing_family_id').value = editData.family_id;

    //load existing mid name
    if (editData.middle_name) {
        document.getElementById('middle_name_select').value = 'input';
        document.getElementById('middle_name').value = editData.middle_name;
        toggleNAControl('middle_name'); 
    }

//load existing number
    if (editData.contact_number) {
        document.getElementById('contact_number_select').value = 'input';
        document.getElementById('contact_number').value = editData.contact_number;
        toggleNAControl('contact_number'); 
    }
  }
  
  residentModal.classList.add('open');
}
function closeResidentModal(){ residentModal.classList.remove('open'); }

function openFamilyModal(editData){
  document.getElementById('familyModalTitle').innerText = editData ? 'Edit Family' : 'Add Family';
  familyForm.reset();
  if (editData){
    document.getElementById('family_id').value = editData.family_id;
    document.getElementById('family_name').value = editData.family_name;
    document.getElementById('household_number').value = editData.household_number ?? '';
    document.getElementById('address').value = editData.address ?? '';
  } else {
    document.getElementById('family_id').value = ''; 
  }
  familyModal.classList.add('open');
}
function closeFamilyModal(){ familyModal.classList.remove('open'); }

function openMembersModal(){ membersModal.classList.add('open'); }
function closeMembersModal(){ membersModal.classList.remove('open'); }

function toggleBelongs(){
  const v = document.getElementById('belongs').value;
  document.getElementById('existingFamilyArea').style.display = (v==='yes')?'block':'none';
  document.getElementById('newFamilyArea').style.display = (v==='no')?'block':'none';
}
document.getElementById('belongs').addEventListener('change', toggleBelongs);

async function loadFamiliesSelect(){
  const res = await api('listFamilies', {}, 'GET');
  const sel = document.getElementById('existing_family_id');
  sel.innerHTML = '';
  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = 'Select a Family (Household # | Name)';
  defaultOpt.disabled = true;
  defaultOpt.selected = true;
  sel.appendChild(defaultOpt);

  (res.data || []).forEach(f=>{
    const opt = document.createElement('option');
    opt.value = f.family_id; 
    opt.textContent = `${f.household_number || 'N/A'} | ${f.family_name}`;
    sel.appendChild(opt);
  });
}

function renderResidents(rows){
  const tbody = document.querySelector('#residentTable tbody');
  tbody.innerHTML='';
  rows.forEach(r=>{
  
    const occupationDisplay = (r.occupation === '0' || !r.occupation) 
        ? 'N/A' 
        : escapeHtml(r.occupation);
    
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.person_id}</td>
      <td>${escapeHtml(r.first_name)} ${r.middle_name?escapeHtml(r.middle_name)+' ':''}${escapeHtml(r.last_name)}</td>
      <td><span class="badge">${escapeHtml(r.family_name)}</span></td>
      <td>${escapeHtml(r.gender)}</td>
      <td>${escapeHtml(r.date_of_birth)}</td>
      <td>${r.age ?? ''}</td>
      <td>${escapeHtml(r.relationship_to_head)}</td>
      <td>${occupationDisplay}</td> 
      <td>
        <button class="ghost" data-edit='${JSON.stringify(r)}'>Edit</button>
        <button data-del="${r.person_id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderFamilyMembers(rows, familyName) {
    const title = document.getElementById('membersModalTitle');
    const tbody = document.querySelector('#membersTable tbody');
    tbody.innerHTML = '';
    
    title.innerText = `Members of the ${familyName}`;

    rows.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${r.person_id}</td>
            <td>${escapeHtml(r.first_name)} ${r.middle_name ? escapeHtml(r.middle_name) + ' ' : ''}${escapeHtml(r.last_name)}</td>
            <td>${escapeHtml(r.gender)}</td>
            <td>${r.age ?? ''}</td>
            <td>${escapeHtml(r.relationship_to_head)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function escapeHtml(s){ return s==null?'' : s.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

async function loadResidents(){
  const res = await api('listResidents', {}, 'GET');
  if (res.ok) {
    renderResidents(res.data);
    updateTotalResidents(); // Update the total residents count here
  } else {
    alert(res.error || 'Error loading residents');
  }
}

document.getElementById('addResidentBtn').addEventListener('click', ()=>openResidentModal());
document.getElementById('addFamilyBtn').addEventListener('click', ()=>openFamilyModal());

document.getElementById('saveResidentBtn').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  const originalText = btn.textContent;

  if (!residentForm.reportValidity()) return;

  btn.disabled = true;
  btn.textContent = 'Checking...';

  try {
    const personId = document.getElementById('person_id').value.trim(); // Get the person_id (empty if adding)
    const firstName = document.getElementById('first_name').value.trim();
    const middleName = document.getElementById('middle_name').value.trim();
    const lastName = document.getElementById('last_name').value.trim();

    // Check for duplicate resident
    const duplicateCheck = await api('checkDuplicateResident', {
      person_id: personId, // Include person_id in the payload
      first_name: firstName,
      middle_name: middleName,
      last_name: lastName,
    });

    if (duplicateCheck.ok && duplicateCheck.isDuplicate) {
      alert('A resident with the same name already exists. Please check the details.');
      document.getElementById('first_name').classList.add('error');
      document.getElementById('middle_name').classList.add('error');
      document.getElementById('last_name').classList.add('error');
      btn.disabled = false;
      btn.textContent = originalText;
      return;
    }

    // Proceed with saving the resident
    const fd = new FormData(residentForm);
    const action = fd.get('action');
    if (action === 'updateResident') {
      fd.append('family_id', document.getElementById('existing_family_id').value);
    }

    const res = await fetch('api.php', { method: 'POST', body: fd }).then(r => r.json());

    if (res.ok) {
      closeResidentModal();
      loadResidents(); // This will call updateTotalResidents()
    } else {
      alert(res.error || 'Failed to save resident.');
    }
  } catch (error) {
    console.error(error);
    alert('A network error occurred.');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
});

document.querySelector('#residentTable tbody').addEventListener('click', async (e) => {
  const editBtn = e.target.closest('button[data-edit]');
  const delBtn = e.target.closest('button[data-del]');
  if (editBtn) {
    const data = JSON.parse(editBtn.getAttribute('data-edit'));
    openResidentModal(data);
  } else if (delBtn) {
    if (confirm('Delete this resident?')) {
      const btn = delBtn;
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Deleting...';

      try {
        const res = await api('deleteResident', { person_id: btn.getAttribute('data-del') });
        if (res.ok) {
          loadResidents(); // This will call updateTotalResidents()
        } else {
          alert(res.error || 'Failed to delete resident.');
        }
      } catch (error) {
        console.error(error);
        alert('A network error occurred.');
      } finally {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    }
  }
});

// Family table
function renderFamilies(rows){
  const tbody = document.querySelector('#familyTable tbody');
  tbody.innerHTML='';
  rows.forEach(f=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${f.family_id}</td>
      <td>${escapeHtml(f.family_name)}</td>
      <td>${escapeHtml(f.household_number || '')}</td>
      <td>${escapeHtml(f.address || '')}</td>
      <td>${f.members || 0}</td>
      <td>
        <button data-fid='${f.family_id}'>See Members</button> <button class="ghost" data-fedit='${JSON.stringify(f)}'>Edit</button>
        <button data-fdel="${f.family_id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}
async function loadFamilies(){
  const res = await api('listFamiliesWithMembers', {}, 'GET');
  if (res.ok) {
    renderFamilies(res.data);
    updateTotalFamilies(); // Ensure the total is updated after rendering
  } else {
    alert(res.error || 'Error loading families');
  }
}

document.getElementById('saveFamilyBtn').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  const originalText = btn.textContent;

  if (!familyForm.reportValidity()) return;

  btn.disabled = true;
  btn.textContent = 'Saving...';

  let res;
  try {
    const payload = {
      family_id: document.getElementById('family_id').value,
      family_name: document.getElementById('family_name').value,
      household_number: document.getElementById('household_number').value,
      address: document.getElementById('address').value,
    };

    if (payload.family_id) {
      res = await api('updateFamily', payload);
    } else {
      res = await api('createFamily', payload);
    }

    if (res.ok) {
      closeFamilyModal();
      loadFamiliesSelect();
      loadFamilies();
      updateTotalFamilies(); // Update the total household count here
    } else {
      alert(res.error || 'Failed to save family.');
    }
  } catch (error) {
    console.error(error);
    alert('A network error occurred.');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
});

document.querySelector('#familyTable tbody').addEventListener('click', async (e)=>{
  const viewBtn = e.target.closest('button[data-fid]'); 
  const editBtn = e.target.closest('button[data-fedit]');
  const delBtn = e.target.closest('button[data-fdel]');

  if (viewBtn) {
    const family_id = viewBtn.getAttribute('data-fid');
    const row = viewBtn.closest('tr');
    const familyName = row.children[1].textContent; 
    
    const originalText = viewBtn.textContent;
    viewBtn.disabled = true;
    viewBtn.textContent = 'Loading...';

    try {
        const res = await api('listFamilyMembers', {family_id}, 'GET');
        if (res.ok) {
            renderFamilyMembers(res.data, familyName);
            openMembersModal();
        } else {
            alert(res.error || 'Failed to load family members.');
        }
    } catch (error) {
        console.error(error);
        alert('A network error occurred.');
    } finally {
        viewBtn.disabled = false;
        viewBtn.textContent = originalText;
    }
  } else if (editBtn){
    const data = JSON.parse(editBtn.getAttribute('data-fedit'));
    openFamilyModal(data);
  } else if (delBtn){
    if (confirm('Delete this family? This will fail if residents still reference it.')){
      const btn = delBtn; 
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Deleting...';
      
      try {
        const res = await api('deleteFamily', {family_id: btn.getAttribute('data-fdel')});
        if(res.ok){ 
          loadFamilies(); 
          loadFamiliesSelect(); 
        } else {
          alert(res.error || 'Failed to delete family.');
        }
      } catch(error) {
        console.error(error);
        alert('A network error occurred.');
      } finally {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    }
  }
});

document.querySelector('#familyTable tbody').addEventListener('click', async (e) => {
  const delBtn = e.target.closest('button[data-fdel]');
  if (delBtn) {
    if (confirm('Delete this family? All its members will also be deleted.')) {
      const btn = delBtn;
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Deleting...';

      try {
        const res = await api('deleteFamily', { family_id: btn.getAttribute('data-fdel') });
        if (res.ok) {
          loadFamilies(); // Reload the families table
          loadResidents(); // Reload the residents table to reflect changes
        } else {
          alert(res.error || 'Failed to delete family.');
        }
      } catch (error) {
        console.error(error);
        alert('A network error occurred.');
      } finally {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    }
  }
});

// search function 
async function filterResidents(term){
  if (term === '') {
    loadResidents();
    return;
  }
  const res = await api('searchResidents', {term}, 'GET');
  if (res.ok) renderResidents(res.data);
}


// changing Search when switched between residents and family list
document.getElementById('searchBox').addEventListener('input', async (e)=>{
  const term = e.target.value.trim();
  const activeView = document.querySelector('.tab.active').getAttribute('data-view');
  if (activeView==='residents'){
    filterResidents(term);
  } else {
    const rows = document.querySelectorAll('#familyTable tbody tr');
    rows.forEach(row=>{
      const txt = row.textContent.toLowerCase();
      row.style.display = txt.includes(term.toLowerCase()) ? '' : 'none';
    });
  }
});

function updateTotalFamilies() {
  const familyTableBody = document.querySelector('#familyTable tbody');
  const totalFamilies = familyTableBody ? familyTableBody.rows.length : 0;
  document.getElementById('totalFamilies').textContent = totalFamilies;
}

function updateTotalResidents() {
  const residentTableBody = document.querySelector('#residentTable tbody');
  const totalResidents = residentTableBody ? residentTableBody.rows.length : 0;
  document.getElementById('totalResidents').textContent = totalResidents;
}

// Example: Adding a family
function addFamily(familyData) {
  const familyTableBody = document.querySelector('#familyTable tbody');
  const newRow = familyTableBody.insertRow();

  newRow.innerHTML = `
    <td>${familyTableBody.rows.length}</td>
    <td>${familyData.familyName}</td>
    <td>${familyData.householdNumber}</td>
    <td>${familyData.address}</td>
    <td>${familyData.members}</td>
    <td>
      <button onclick="editFamily(${familyData.id})">Edit</button>
      <button onclick="deleteFamily(${familyData.id})">Delete</button>
    </td>
  `;

  updateTotalFamilies();
}

document.addEventListener('DOMContentLoaded', () => {
  updateTotalFamilies();
});

document.getElementById('familyForm').addEventListener('submit', function (event) {
  event.preventDefault();

  const familyData = {
    familyName: document.getElementById('family_name').value,
    householdNumber: document.getElementById('household_number').value,
    address: document.getElementById('address').value,
    // Remove barangay_id reference
  };

  // Save familyData to the database or process it as needed
  console.log('Family data:', familyData);

  // Call the function to update the total families count
  updateTotalFamilies();
});

function init(){
  loadFamiliesSelect();
  loadResidents();
  updateActionButtonVisibility('residents'); 
}
init();