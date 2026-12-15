"use client";

// Configuration/userconfiguration ("Edit Users"): the user list with its five row actions, and
// the Add user form that Edit fills in.
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapModal from "@/components/legacy/BootstrapModal";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import BootstrapToggle from "@/components/legacy/BootstrapToggle";
import LegacyDataTable, { type LegacyColumn } from "@/components/legacy/LegacyDataTable";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { amsPost } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";

interface UserRow {
  USERNAME: string;
  CALLING_NAME: string;
  DESIGNATION: string;
  LOCATION: string;
  EMPLOYEE_TYPE: string;
  DETAILS: string;
  EDIT: string;
  UPDATE: string;
  DELETE: string;
  RESET_PW: string;
}

interface Location {
  LOCATION: string;
  LOCATION_ID: string;
}
interface DesignationType {
  DESIGNATION_TYPE: string;
  DESIGNATION_TYPE_ID: string;
}
interface Designation {
  DESIGNATION: string;
  DESIGNATION_ID: string;
}
interface Supervisor {
  USERNAME: string;
  CALLING_NAME: string;
}
interface Notification {
  REQUEST_TYPE_ID: string;
  NOTIFICATION_TYPE: "Sms" | "Email";
}

type UserDic = Record<string, string | null>;

interface InitialData {
  userDic: UserDic;
  locationList: Location[];
  designationTypeList: DesignationType[];
  designationList: Designation[];
  supervisorList: Supervisor[];
  notificationList: Notification[];
}

const REPORT_NAME = "User list";

const iconClass = (name: string) => (cellData: string) => (cellData !== "N/A" ? name : undefined);

const COLUMNS: LegacyColumn<UserRow>[] = [
  { title: "Username", data: (r) => r.USERNAME },
  { title: "Calling name", data: (r) => r.CALLING_NAME },
  { title: "Designation", data: (r) => r.DESIGNATION },
  { title: "Work Location", data: (r) => r.LOCATION },
  { title: "Employee Type", data: (r) => r.EMPLOYEE_TYPE },
  { title: "", data: (r) => r.DETAILS, cellClass: iconClass("icon-detail-data") },
  { title: "", data: (r) => r.EDIT, cellClass: iconClass("icon-edit-data") },
  { title: "", data: (r) => r.UPDATE, cellClass: iconClass("icon-update-data") },
  { title: "", data: (r) => r.DELETE, cellClass: iconClass("icon-delete-data") },
  { title: "", data: (r) => r.RESET_PW, cellClass: iconClass("icon-reset-pw") },
];

const NOTIFICATIONS: [string, string][] = [
  ["1", "Account request"],
  ["2", "Attendance request"],
  ["3", "Leave request"],
  ["4", "Pre Work on holiday request"],
  ["5", "Pre movement request"],
  ["6", "Roster request"],
  ["7", "Movement closure request"],
  ["8", "Post Work on holiday request"],
  ["9", "TimeCard request"],
  ["10", "Leave cancel request"],
  ["11", "Account edit request"],
];

const GENDERS: SelectOption[] = [
  { value: "Male", text: "Male" },
  { value: "Female", text: "Female" },
];
const EMPLOYEE_TYPES: SelectOption[] = [
  { value: "Normal", text: "Normal employee" },
  { value: "Roster", text: "Roster employee" },
];

/** The <input type="text"> fields; Add clears all of them ($('.input-body').find('input:text')). */
const TEXT_FIELDS = [
  "inputUsername",
  "inputNameWithInitials",
  "inputNameForInitials",
  "inputCallingName",
  "inputEPFNumber",
  "inputDateOfBirth",
  "inputNic",
  "inputDistranceToWork",
  "inputPersonalMobile",
  "inputPersonalLandline",
  "inputOfficialMobile",
  "inputOfficialLandline",
  "inputPersonalEmail",
  "inputOfficialEmail",
  "inputBankName",
  "inputAccountNumber",
  "inputBranchName",
  "inputBankCode",
  "inputBranchCode",
  "inputPermanentDate",
  "inputCurrentWorkingPlace",
  "inputRecruitmentDate",
] as const;
type TextField = (typeof TEXT_FIELDS)[number];

/** Set in $(document).ready and again by Add. */
const DEFAULT_DATES: Partial<Record<TextField, string>> = {
  inputDateOfBirth: "1990/07/10",
  inputRecruitmentDate: "2010/07/10",
  inputPermanentDate: "2011/07/10",
};

const emptyText = () => ({ ...Object.fromEntries(TEXT_FIELDS.map((f) => [f, ""])), ...DEFAULT_DATES }) as Record<TextField, string>;

/** $('#select').val(x) on a single select: an unknown value leaves nothing selected. */
const pickable = (options: SelectOption[], value: string | null | undefined) =>
  value != null && options.some((o) => o.value === value) ? value : null;

type ModalName = "modalAddElement" | "modalUserDetails" | "modalPrivileges" | "modalConfirmDelete";

export default function EditUsers() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [initKey, setInitKey] = useState(0);
  const [openModal, setOpenModal] = useState<ModalName | null>(null);
  const [serverHtml, setServerHtml] = useState({ modalUserDetails: "", modalPrivileges: "" });
  const [usernameDelete, setUsernameDelete] = useState("");

  const [text, setText] = useState(emptyText);
  // The original ships these two textareas holding "452, Narammala" and "N/A". That text is shown
  // as placeholders instead, so it is never sent as data. Add only clears text inputs, as there.
  const [permanentAddress, setPermanentAddress] = useState("");
  const [previousWorkingPlaces, setPreviousWorkingPlaces] = useState("");
  const [usernameStyled, setUsernameStyled] = useState(false);
  const [gender, setGender] = useState<string | null>("Male");
  const [employeeType, setEmployeeType] = useState<string | null>("Normal");
  const [locations, setLocations] = useState<SelectOption[]>([]);
  const [location, setLocation] = useState<string | null>("");
  const [designationTypes, setDesignationTypes] = useState<SelectOption[]>([]);
  const [designationType, setDesignationType] = useState<string | null>("");
  const [designations, setDesignations] = useState<SelectOption[]>([]);
  const [designation, setDesignation] = useState<string | null>("");
  const [supervisors, setSupervisors] = useState<SelectOption[]>([]);
  const [supervisor, setSupervisor] = useState<string | null>("");
  const [subordinates, setSubordinates] = useState({ checked: false, shownOn: false });
  const [notifications, setNotifications] = useState<Record<string, boolean>>({});
  const [profilePreview, setProfilePreview] = useState<string | undefined>(undefined);
  const profilePictureRef = useRef<HTMLInputElement>(null);
  const passbookCopyRef = useRef<HTMLInputElement>(null);

  const setField = (field: TextField) => (value: string) => setText((t) => ({ ...t, [field]: value }));
  const onText = (field: TextField) => (e: ChangeEvent<HTMLInputElement>) => setField(field)(e.target.value);

  const errorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });

  function showServerHtml(name: "modalUserDetails" | "modalPrivileges", html: string) {
    setServerHtml((current) => ({ ...current, [name]: html }));
    setOpenModal(name);
  }

  async function viewData() {
    const result = await ajax(amsPost<UserRow[]>("Configuration/UserListRequested", {}));
    if (!result.isSuccess) {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
      return;
    }
    setRows(result.dataBundle);
    setInitKey((k) => k + 1);
  }

  function addNew() {
    setText(emptyText());
    setUsernameStyled(true);
    setOpenModal("modalAddElement");
  }

  async function loadLocations() {
    const result = await ajax(amsPost<Location[]>("Main/AllLocationsRequested"));
    if (!result.isSuccess) return errorAlert(result);
    setLocations(result.dataBundle.map((l) => ({ value: l.LOCATION_ID, text: l.LOCATION })));
  }

  async function loadDesignationTypes() {
    const result = await ajax(amsPost<DesignationType[]>("Main/AllDesignationTypesRequested"));
    if (!result.isSuccess) return errorAlert(result);
    setDesignationTypes(result.dataBundle.map((t) => ({ value: t.DESIGNATION_TYPE_ID, text: t.DESIGNATION_TYPE })));
  }

  async function loadDesignations(designationTypeId: string | null) {
    const result = await ajax(amsPost<Designation[]>("Main/AllDesignationsRequested", { designationTypeId }));
    if (!result.isSuccess) return errorAlert(result);
    setDesignations((current) => [
      ...current,
      ...result.dataBundle.map((d) => ({ value: d.DESIGNATION_ID, text: d.DESIGNATION })),
    ]);
  }

  async function loadSupervisors() {
    const result = await ajax(amsPost<Supervisor[]>("Main/AllSupervisorsRequested"));
    if (!result.isSuccess) return errorAlert(result);
    setSupervisors(result.dataBundle.map((s) => ({ value: s.USERNAME, text: `${s.USERNAME}-${s.CALLING_NAME}` })));
  }

  function changeDesignationType(value: string) {
    setDesignationType(value);
    setDesignations([]);
    setDesignation("");
    loadDesignations(value);
  }

  function onProfilePicture(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    setProfilePreview(files && files.length > 0 ? URL.createObjectURL(files[0]) : "");
  }

  async function submitUser() {
    const formData = new FormData();
    const profilePicture = profilePictureRef.current?.files;
    if (profilePicture?.length === 1) formData.append("profilePicture", profilePicture[0]);
    const passbookCopy = passbookCopyRef.current?.files;
    if (passbookCopy?.length === 1) formData.append("passbookCopy", passbookCopy[0]);

    const accountBasicDataDic = {
      USERNAME: text.inputUsername,
      CALLING_NAME: text.inputCallingName,
      GENDER: gender,
      NAME_WITH_INITIALS: text.inputNameWithInitials,
      NAME_REPRESENTED_BY_INITIALS: text.inputNameForInitials,
      LOCATION_ID: location,
      DESIGNATION_ID: designation,
      DATE_OF_BIRTH: text.inputDateOfBirth,
      NIC: text.inputNic,
      PERMANENT_ADDRESS: permanentAddress,
      DISTANCE_FROM_HOME_TO_OFFICE: text.inputDistranceToWork,
      EPF_NUMBER: text.inputEPFNumber,
      PERSONAL_MOBILE_NUMBER: text.inputPersonalMobile,
      PERSONAL_LAND_NUMBER: text.inputPersonalLandline,
      OFFICIAL_MOBILE_NUMBER: text.inputOfficialMobile,
      OFFICIAL_LAND_NUMBER: text.inputOfficialLandline,
      PERSONAL_EMAIL: text.inputPersonalEmail,
      OFFICE_EMAIL: text.inputOfficialEmail,
      IMM_USERNAME: supervisor,
      EMPLOYEE_TYPE: employeeType,
      BANK_NAME: text.inputBankName,
      BANK_BRANCH: text.inputBranchName,
      BANK_CODE: text.inputBankCode,
      BRANCH_CODE: text.inputBranchCode,
      BANK_ACCOUNT_NUMBER: text.inputAccountNumber,
      PERMANENT_DATE: text.inputPermanentDate,
      CURRENT_WORKING_PLACE: text.inputCurrentWorkingPlace,
      RECRUITED_DATE: text.inputRecruitmentDate,
      PREVIOUS_WORKING_PLACES: previousWorkingPlaces,
      SUBORDINATE_AVAILABILITY: subordinates.checked ? "1" : "0",
    };
    const notificationConfigurationList = NOTIFICATIONS.flatMap(([id]) =>
      (["Sms", "Email"] as const)
        .filter((type) => notifications[`${id}-${type}`])
        .map((type) => ({ REQUEST_TYPE_ID: id, NOTIFICATION_TYPE: type, EMPLOYEE_NUMBER: text.inputUsername })),
    );
    formData.append("accountBasicDataDic", JSON.stringify(accountBasicDataDic));
    formData.append("notificationConfigurationList", JSON.stringify(notificationConfigurationList));

    const result = await ajax(amsPost<unknown>("Configuration/UserDetailsUpdated", formData));
    if (result.isSuccess) {
      await sweetAlert({ title: "Successfully added.", text: "Data has been added successfully", type: "success" });
      window.location.reload();
    } else {
      await sweetAlert({ title: "Error", text: `${result.errorMessage} ${result.errorShow}`, type: "error" });
    }
  }

  async function userDetails(username: string) {
    const result = await ajax(amsPost<string>("Configuration/UserDetailsRequested", { username }));
    if (result.isSuccess) showServerHtml("modalUserDetails", result.dataBundle);
    else await errorAlert(result);
  }

  async function editUser(username: string) {
    const result = await ajax(amsPost<InitialData>("Configuration/UpdateUserInitialDataRequested", { username }));
    if (!result.isSuccess) return errorAlert(result);
    setUsernameStyled(true);
    const { userDic, locationList, designationTypeList, designationList, supervisorList, notificationList } =
      result.dataBundle;
    const value = (key: string) => userDic[key] ?? "";

    setText((t) => ({
      ...t,
      inputUsername: value("USERNAME"),
      inputCallingName: value("CALLING_NAME"),
      inputNameWithInitials: value("NAME_WITH_INITIALS"),
      inputNameForInitials: value("NAME_REPRESENTED_BY_INITIALS"),
      inputDateOfBirth: value("DATE_OF_BIRTH"),
      inputNic: value("NIC"),
      inputDistranceToWork: value("DISTANCE_FROM_HOME_TO_OFFICE"),
      inputEPFNumber: value("EPF_NUMBER"),
      inputPersonalMobile: value("PERSONAL_MOBILE_NUMBER"),
      inputPersonalLandline: value("PERSONAL_LAND_NUMBER"),
      inputOfficialMobile: value("OFFICIAL_MOBILE_NUMBER"),
      inputOfficialLandline: value("OFFICIAL_LAND_NUMBER"),
      inputPersonalEmail: value("PERSONAL_EMAIL"),
      inputOfficialEmail: value("OFFICE_EMAIL"),
      inputBankName: value("BANK_NAME"),
      inputBranchName: value("BANK_BRANCH"),
      inputBankCode: value("BANK_CODE"),
      inputBranchCode: value("BRANCH_CODE"),
      inputAccountNumber: value("BANK_ACCOUNT_NUMBER"),
      inputPermanentDate: value("PERMANENT_DATE"),
      inputCurrentWorkingPlace: value("CURRENT_WORKING_PLACE"),
      inputRecruitmentDate: value("RECRUITED_DATE"),
    }));
    setPermanentAddress(value("PERMANENT_ADDRESS"));
    setPreviousWorkingPlaces(value("PREVIOUS_WORKING_PLACES"));
    setGender(pickable(GENDERS, userDic.GENDER));
    setEmployeeType(pickable(EMPLOYEE_TYPES, userDic.EMPLOYEE_TYPE));

    const locationOptions = locationList.map((l) => ({ value: l.LOCATION_ID, text: l.LOCATION }));
    setLocations(locationOptions);
    setLocation(pickable(locationOptions, userDic.LOCATION_ID));
    const typeOptions = designationTypeList.map((t) => ({ value: t.DESIGNATION_TYPE_ID, text: t.DESIGNATION_TYPE }));
    setDesignationTypes(typeOptions);
    setDesignationType(pickable(typeOptions, userDic.DESIGNATION_TYPE_ID));
    const designationOptions = designationList.map((d) => ({ value: d.DESIGNATION_ID, text: d.DESIGNATION }));
    setDesignations(designationOptions);
    setDesignation(pickable(designationOptions, userDic.DESIGNATION_ID));
    const supervisorOptions = supervisorList.map((s) => ({ value: s.USERNAME, text: `${s.USERNAME}-${s.CALLING_NAME}` }));
    setSupervisors(supervisorOptions);
    setSupervisor(pickable(supervisorOptions, userDic.IMM_USERNAME));

    // checkBoxSubordinatesAvailable.checked is set directly, so the toggle keeps its old look.
    setSubordinates((s) => ({ ...s, checked: userDic.SUBORDINATE_AVAILABILITY === "1" }));
    // bootstrapToggle('on') for each listed notification; none is ever turned off here.
    setNotifications((current) => ({
      ...current,
      ...Object.fromEntries(notificationList.map((n) => [`${n.REQUEST_TYPE_ID}-${n.NOTIFICATION_TYPE}`, true])),
    }));
    setOpenModal("modalAddElement");
  }

  async function privileges(username: string) {
    const result = await ajax(amsPost<string>("Configuration/UpdatePrivilegeDataRequested", { username }));
    if (result.isSuccess) showServerHtml("modalPrivileges", result.dataBundle);
    else await errorAlert(result);
  }

  async function submitPrivileges(button: HTMLElement, container: HTMLElement) {
    setOpenModal(null);
    const username = button.parentElement?.querySelector<HTMLInputElement>(".username-privilege")?.value ?? "";
    const privilegeList = Array.from(container.querySelectorAll<HTMLTableElement>(".privilege-table-main")).flatMap(
      (table) =>
        Array.from(table.tBodies[0]?.rows ?? [])
          .filter((row) => row.querySelector("input")?.checked)
          .map((row) => ({
            PRIVILEGE_CONFIGURATION_ID: row.cells[0].innerHTML.trim(),
            PRIVILEGE_DATA_ID: row.cells[1].innerHTML.trim(),
          })),
    );
    const formData = new FormData();
    formData.append("username", JSON.stringify(username));
    formData.append("privilegeList", JSON.stringify(privilegeList));
    const result = await ajax(amsPost<unknown>("Configuration/UserConfigurationUpdated", formData));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success !", text: "User has been configured successfully.", type: "success" });
    } else {
      await errorAlert(result);
    }
    window.location.reload();
  }

  async function deleteUser() {
    const result = await ajax(amsPost<unknown>("Configuration/UserTerminationRequested", { username: usernameDelete }));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success !", text: "User has been removed successfully.", type: "success" });
      window.location.reload();
    } else {
      await errorAlert(result);
    }
  }

  async function resetPassword(username: string) {
    const result = await ajax(amsPost<unknown>("Configuration/ResetPasswordRequested", { username }));
    if (result.isSuccess) {
      await sweetAlert({ title: "Success !", text: "User has been updated successfully.", type: "success" });
      window.location.reload();
    } else {
      await errorAlert(result);
    }
  }

  function onCellClick(_row: UserRow, cell: HTMLTableCellElement) {
    const tr = cell.parentElement as HTMLTableRowElement;
    const username = tr.cells[0].innerText;
    if (cell.classList.contains("icon-detail-data")) userDetails(username);
    else if (cell.classList.contains("icon-edit-data")) editUser(username);
    else if (cell.classList.contains("icon-update-data")) privileges(username);
    else if (cell.classList.contains("icon-delete-data")) {
      setUsernameDelete(username);
      setOpenModal("modalConfirmDelete");
    } else if (cell.classList.contains("icon-reset-pw")) resetPassword(username);
  }

  // Object URLs from the photo preview are released when replaced, as the page is left.
  useEffect(() => {
    return () => {
      if (profilePreview) URL.revokeObjectURL(profilePreview);
    };
  }, [profilePreview]);

  const closeModal = () => setOpenModal(null);

  const textInput = (field: TextField, label: string, placeholder: string, options: { group?: boolean; name?: string } = {}) => {
    const input = (
      <input
        id={field}
        value={text[field]}
        onChange={onText(field)}
        name={options.name}
        type="text"
        placeholder={placeholder}
        className="form-control input-md"
        style={field === "inputUsername" && usernameStyled ? { opacity: 1 } : undefined}
      />
    );
    return (
      <div className="col-md-4 pad-form-data">
        <div className="form-group">
          <label htmlFor={field}>{label}</label>
          {options.group ? <div className="input-group">{input}</div> : input}
        </div>
      </div>
    );
  };

  const dateInput = (field: TextField, label: string, className: string) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={field}>{label}</label>
        <BootstrapDatepicker
          id={field}
          readOnly
          className={className}
          placeholder="date"
          type="text"
          format="yyyy/mm/dd"
          value={text[field]}
          onChange={setField(field)}
        />
      </div>
    </div>
  );

  const selectField = (id: string, label: string, control: ReactNode) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={id}>{label}</label>
        {control}
      </div>
    </div>
  );

  const section = (heading: string, body: ReactNode) => (
    <div className="col-md-12 card-sec">
      <h5>{heading}</h5>
      <hr />
      <div className="col-md-12 pad-form-data">{body}</div>
    </div>
  );

  return (
    <>
      <div className="row">
        <div className="col-md-12 pad-main">
          <div className="row">
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <div className="row">
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonViewData" className="btn btn-outline-danger w-100" onClick={viewData}>
                            View Users
                          </button>
                        </div>
                        <div className="col-md-2 pad-dash">
                          <button type="button" id="buttonAddNew" className="btn btn-outline-success w-100" onClick={addNew}>
                            Add User
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12 card-sec">
              <div className="row mar-dash">
                <div className="col-md-12 pad-dash">
                  <div className="row">
                    <div className="col-md-12 dash-inner main-nav-border">
                      <LegacyDataTable
                        id="tableMain"
                        className="table table-codensed"
                        columns={COLUMNS}
                        rows={rows}
                        initKey={initKey}
                        reportName={REPORT_NAME}
                        onCellClick={onCellClick}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <BootstrapModal
        id="modalAddElement"
        labelledBy="modalRequestDetailsLabel"
        open={openModal === "modalAddElement"}
        onClose={closeModal}
      >
        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header modal-header-success">
              <h5 className="modal-title">Add user</h5>
              <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <div className="modal-body min-height-40 input-body">
              <div className="row">
                <div className="col-md-12 card-sec">
                  <h4>Register Employee</h4>
                  <div className="col-md-12 pad-form-data">
                    <div className="row mar-form-data">
                      {section(
                        "Personal Details",
                        <div className="row mar-form-data">
                          {textInput("inputUsername", "Username", "username")}
                          {selectField(
                            "optionGender",
                            "GENDER",
                            <BootstrapSelect
                              id="optionGender"
                              options={GENDERS}
                              value={gender}
                              onChange={setGender}
                              liveSearch={false}
                              selectClassName="form-control selectpicker show-tick"
                            />,
                          )}
                          {textInput("inputNameWithInitials", "Name With Initials", "Name With Initials", { group: true })}
                          {textInput("inputNameForInitials", "Name Represented By Initials", "Name Represented By Initials", {
                            group: true,
                          })}
                          {textInput("inputCallingName", "Calling Name", "Calling Name", { group: true })}
                          <div className="col-md-2 pad-form-data">
                            <div className="form-group">
                              <label htmlFor="profiePic">Profile Photo</label>
                              <input type="file" id="inputProfilePicture" ref={profilePictureRef} onChange={onProfilePicture} />
                            </div>
                          </div>
                          <div className="col-md-2 pad-form-data">
                            {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL preview */}
                            <img id="imageProfilePicture" className="prof-image-show" src={profilePreview || undefined} alt="" />
                          </div>
                          {textInput("inputEPFNumber", "Employee Provident Fund Number", "EPF Number")}
                          {selectField(
                            "location",
                            "Location",
                            <BootstrapSelect
                              id="optionLocation"
                              options={locations}
                              value={location}
                              onChange={setLocation}
                              onShow={() => {
                                if (locations.length === 0) loadLocations();
                              }}
                              title="Nothing Selected"
                              selectClassName="form-control selectpicker show-tick"
                            />,
                          )}
                          {selectField(
                            "optionDesignationType",
                            "Designation Type",
                            <BootstrapSelect
                              id="optionDesignationType"
                              options={designationTypes}
                              value={designationType}
                              onChange={changeDesignationType}
                              onShow={() => {
                                if (designationTypes.length === 0) loadDesignationTypes();
                              }}
                              title="Nothing Selected"
                              selectClassName="form-control selectpicker show-tick"
                            />,
                          )}
                          {selectField(
                            "optionDesignation",
                            "Designation",
                            <BootstrapSelect
                              id="optionDesignation"
                              options={designations}
                              value={designation}
                              onChange={setDesignation}
                              onShow={() => {
                                if (designations.length === 0) loadDesignations(designationType);
                              }}
                              title="Nothing Selected"
                              selectClassName="form-control selectpicker show-tick"
                            />,
                          )}
                          {selectField(
                            "optionEmployeeType",
                            "Employee type",
                            <BootstrapSelect
                              id="optionEmployeeType"
                              options={EMPLOYEE_TYPES}
                              value={employeeType}
                              onChange={setEmployeeType}
                              liveSearch={false}
                              selectClassName="form-control selectpicker show-tick"
                            />,
                          )}
                          {dateInput("inputDateOfBirth", "Date of Birth", "form-control datepicker ")}
                          <div className="col-md-4 pad-form-data">
                            <div className="form-group">
                              <label htmlFor="inputNic">NIC</label>
                              <input id="inputNic" value={text.inputNic} onChange={onText("inputNic")} className="form-control" type="text" />
                            </div>
                          </div>
                          <div className="col-md-4 pad-form-data">
                            <div className="form-group">
                              <label htmlFor="inputPermenantAddress">Permanent Address</label>
                              <textarea
                                id="inputPermenantAddress"
                                rows={3}
                                placeholder="452, Narammala"
                                className="form-control input-md"
                                value={permanentAddress}
                                onChange={(e) => setPermanentAddress(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="col-md-4 pad-form-data">
                            <div className="form-group">
                              <label htmlFor="inputDistranceToWork">Distance From Home To Work (km)</label>
                              <input
                                id="inputDistranceToWork"
                                value={text.inputDistranceToWork}
                                onChange={onText("inputDistranceToWork")}
                                type="text"
                                placeholder="Distance From Home To Work"
                                className="form-control input-md"
                              />
                            </div>
                            <span className="red-color">This distance will be used when calculating election leaves</span>
                          </div>
                        </div>,
                      )}
                      {section(
                        "Contact Details",
                        <div className="row mar-form-data">
                          {textInput("inputPersonalMobile", "Personal Mobile Number", "Personal Mobile", { name: "perMobile" })}
                          {textInput("inputPersonalLandline", "Personal Land Number", "Personal Land")}
                          {textInput("inputOfficialMobile", "Official Mobile Number", "Official Mobile")}
                          {textInput("inputOfficialLandline", "Official Land Number", "Official Land")}
                          {textInput("inputPersonalEmail", "Personal Email", "Personal Email")}
                          {textInput("inputOfficialEmail", "Official Email", "Official Email")}
                        </div>,
                      )}
                      {section(
                        "Bank Details",
                        <div className="row mar-form-data">
                          {textInput("inputBankName", "Bank Name", "Bank Name")}
                          {textInput("inputAccountNumber", "Bank Account Number", "Bank Account Number")}
                          {textInput("inputBranchName", "Bank Branch", "Bank Branch")}
                          {textInput("inputBankCode", "Bank Code", "Bank Code", { name: "bankCode" })}
                          {textInput("inputBranchCode", "Branch Code", "Branch Code", { name: "branchCode" })}
                          <div className="col-md-4 pad-form-data">
                            <div className="form-group">
                              <label htmlFor="inputPassbookCopy">Scanned Copy of first page in passbook</label>
                              <input type="file" id="inputPassbookCopy" ref={passbookCopyRef} />
                            </div>
                          </div>
                        </div>,
                      )}
                      {section(
                        "Official Details",
                        <div className="row mar-form-data">
                          {selectField(
                            "optionImmediateSupervisor",
                            "Immediate Supervisor",
                            <BootstrapSelect
                              id="optionImmediateSupervisor"
                              options={supervisors}
                              value={supervisor}
                              onChange={setSupervisor}
                              onShow={() => {
                                if (supervisors.length === 0) loadSupervisors();
                              }}
                              title="Nothing Selected"
                              selectClassName="form-control selectpicker show-tick"
                            />,
                          )}
                          {dateInput("inputPermanentDate", "Permanent Recruitment Date for CEB", "form-control datepicker")}
                          <div className="col-md-4 pad-form-data">
                            <div className="form-group">
                              <label htmlFor="inputCurrentWorkingPlace">Current Working Place</label>
                              <input
                                id="inputCurrentWorkingPlace"
                                value={text.inputCurrentWorkingPlace}
                                onChange={onText("inputCurrentWorkingPlace")}
                                className="form-control"
                                placeholder="Current Working Place"
                                type="text"
                              />
                            </div>
                          </div>
                          {dateInput("inputRecruitmentDate", "Recruitment Date for Current Working Place", "form-control datepicker")}
                          <div className="col-md-4 pad-form-data">
                            <div className="form-group">
                              <label htmlFor="inputPreviousWorkingPlaces">Previous Working Places</label>
                              <textarea
                                className="form-control"
                                id="inputPreviousWorkingPlaces"
                                rows={3}
                                placeholder="N/A"
                                value={previousWorkingPlaces}
                                onChange={(e) => setPreviousWorkingPlaces(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="col-md-4 pad-form-data">
                            <div className="form-group">
                              <div className="row">
                                <label htmlFor="checkboxSubordinateAvailable">Have Subordinates ? </label>
                              </div>
                              <div className="row">
                                <BootstrapToggle
                                  id="checkBoxSubordinatesAvailable"
                                  checked={subordinates.checked}
                                  shownOn={subordinates.shownOn}
                                  onToggle={() =>
                                    setSubordinates((s) => ({ checked: !s.checked, shownOn: !s.checked }))
                                  }
                                  on="Have"
                                  off="No"
                                  width={100}
                                />
                              </div>
                            </div>
                          </div>
                        </div>,
                      )}
                      {section(
                        "Notification Details",
                        <div className="row">
                          <div className="col-md-10" id="divNotification">
                            <table className="table table-bordered" id="tableNotification">
                              <thead>
                                <tr>
                                  <th className="d-none"></th>
                                  <th>Notification Method</th>
                                  <th>SMS</th>
                                  <th>Email</th>
                                </tr>
                              </thead>
                              <tbody>
                                {NOTIFICATIONS.map(([id, label]) => (
                                  <tr key={id}>
                                    <td className="d-none">{id}</td>
                                    <td>{label}</td>
                                    {(["Sms", "Email"] as const).map((type) => {
                                      const key = `${id}-${type}`;
                                      return (
                                        <td key={type}>
                                          <BootstrapToggle
                                            className={`${type === "Sms" ? "sms" : "email"}-notification ${key}`}
                                            checked={!!notifications[key]}
                                            onToggle={() => setNotifications((n) => ({ ...n, [key]: !n[key] }))}
                                            on="Enable"
                                            off="Disable"
                                            onstyle="success"
                                            offstyle="danger"
                                            size="small"
                                          />
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>,
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button id="buttonSubmit" className="btn btn-outline-success" onClick={submitUser}>
                Submit
              </button>
              <button className="btn btn-outline-danger" data-dismiss="modal">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </BootstrapModal>

      <div id="divModal">
        <BootstrapModal id="modalRequestDetails" labelledBy="modalRequestDetailsLabel" html="" open={false} onClose={closeModal} />
        <BootstrapModal
          id="modalConfirmDelete"
          labelledBy="modalConfirmDeleteLabel"
          open={openModal === "modalConfirmDelete"}
          onClose={closeModal}
          onContentClick={(target) => {
            if (target.closest("#buttonDeleteSubmit")) deleteUser();
          }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header modal-header-success">
                <h5 className="modal-title">Confirmation of Delete</h5>
                <button type="button" className="close" data-dismiss="modal" aria-label="Close">
                  <span aria-hidden="true">&times;</span>
                </button>
              </div>
              <div className="modal-body min-height-40">
                <div className="row">
                  <div className="col-md-12 pad-dash">
                    <div className="row">
                      <div className="col-md-12">Are you sure you want to remove this user from the system ?</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <input type="hidden" className="username-delete" value={usernameDelete} />
                <button id="buttonDeleteSubmit" className="btn btn-outline-success" data-dismiss="modal">
                  Submit
                </button>
                <button className="btn btn-outline-danger" data-dismiss="modal">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </BootstrapModal>
        <BootstrapModal
          id="modalUserDetails"
          labelledBy="modalUserDetailsLabel"
          html={serverHtml.modalUserDetails}
          open={openModal === "modalUserDetails"}
          onClose={closeModal}
        />
        <BootstrapModal
          id="modalPrivileges"
          labelledBy="modalUserDetailsLabel"
          html={serverHtml.modalPrivileges}
          open={openModal === "modalPrivileges"}
          onClose={closeModal}
          onContentClick={(target, container) => {
            const button = target.closest<HTMLElement>("#buttonPrivilegeSubmit");
            if (button) submitPrivileges(button, container);
          }}
        />
      </div>
    </>
  );
}
