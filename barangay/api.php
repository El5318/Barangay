<?php
header('Content-Type: application/json; charset=utf-8');

$DB_HOST = 'localhost';
$DB_USER = 'root';
$DB_PASS = ''; // default XAMPP
$DB_NAME = 'barangay_profiling'; // adjust if needed

$mysqli = @new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);
if ($mysqli->connect_errno) {
  http_response_code(500);
  echo json_encode(['ok'=>false, 'error'=>'DB connection failed: '.$mysqli->connect_error]);
  exit;
}

function jpost($key, $default=null) { return $_POST[$key] ?? $default; }
$action = $_GET['action'] ?? $_POST['action'] ?? 'listResidents';

try {
  switch ($action) {

    //families 
    case 'listFamiliesWithMembers':
      
      $q = "SELECT f.family_id, f.family_name, f.household_number, f.address, f.family_head_id,
                   CONCAT(p.first_name, ' ', p.last_name) AS head_name,
                   COALESCE(cnt.members,0) AS members
            FROM family f
            LEFT JOIN person p ON p.person_id = f.family_head_id
            LEFT JOIN (
              SELECT family_id, COUNT(*) AS members
              FROM person
              GROUP BY family_id
            ) cnt ON cnt.family_id = f.family_id
            ORDER BY f.family_name ASC";
      $result = $mysqli->query($q);
      $data = $result->fetch_all(MYSQLI_ASSOC);
      echo json_encode(['ok'=>true, 'data'=>$data]);
      break;
    
    case 'listFamilies': // resident modal dropdown for family
      $q = "SELECT family_id, family_name, household_number FROM family ORDER BY family_name ASC";
      $result = $mysqli->query($q);
      $data = $result->fetch_all(MYSQLI_ASSOC);
      echo json_encode(['ok'=>true, 'data'=>$data]);
      break;

    case 'listFamilyMembers':
      $fid = intval($_GET['family_id']);
      $q = "SELECT person_id, first_name, middle_name, last_name, gender, date_of_birth, relationship_to_head, 
                   TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE()) AS age
            FROM person WHERE family_id = $fid ORDER BY person_id ASC";
      $result = $mysqli->query($q);
      $data = $result->fetch_all(MYSQLI_ASSOC);
      echo json_encode(['ok'=>true, 'data'=>$data]);
      break;
      
    case 'createFamily':
      $stmt = $mysqli->prepare("INSERT INTO family (family_name, household_number, address) VALUES (?, ?, ?)");
      $fn = $_POST['family_name'];
      $hn = $_POST['household_number'];
      $a = $_POST['address'];
      $stmt->bind_param("sss", $fn, $hn, $a);
      $stmt->execute();
      $stmt->close();
      echo json_encode(['ok'=>true]);
      break;

    case 'updateFamily':
      $fid = intval($_POST['family_id']);
      $stmt = $mysqli->prepare("UPDATE family SET family_name=?, household_number=?, address=? WHERE family_id=?");
      $fn = $_POST['family_name'];
      $hn = $_POST['household_number'];
      $a = $_POST['address'];
      $stmt->bind_param("sssi", $fn, $hn, $a, $fid);
      $stmt->execute();
      $stmt->close();
      echo json_encode(['ok'=>true]);
      break;

    case 'deleteFamily':
      $family_id = intval($_POST['family_id']);

      // Delete all members of the family
      $stmt = $mysqli->prepare("DELETE FROM person WHERE family_id = ?");
      $stmt->bind_param("i", $family_id);
      $stmt->execute();
      $stmt->close();

      // Delete the family
      $stmt = $mysqli->prepare("DELETE FROM family WHERE family_id = ?");
      $stmt->bind_param("i", $family_id);
      $stmt->execute();
      $stmt->close();

      echo json_encode(['ok' => true]);
      break;

    case 'listResidents':
      $q = "SELECT p.*, f.family_name, TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age,
                   p.occupation, p.educational_attainment, p.contact_number, p.civil_status, p.religion
            FROM person p
            JOIN family f ON f.family_id = p.family_id
            ORDER BY p.last_name ASC";
      $result = $mysqli->query($q);
      $data = $result->fetch_all(MYSQLI_ASSOC);
      echo json_encode(['ok'=>true, 'data'=>$data]);
      break;
      
    case 'searchResidents':
      $term = $mysqli->real_escape_string($_GET['term']);
      $q = "SELECT p.*, f.family_name, TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age,
                   p.occupation, p.educational_attainment, p.contact_number, p.civil_status, p.religion
            FROM person p
            JOIN family f ON f.family_id = p.family_id
            WHERE p.first_name LIKE '%$term%' OR p.last_name LIKE '%$term%' OR f.family_name LIKE '%$term%'
            ORDER BY p.last_name ASC";
      $result = $mysqli->query($q);
      $data = $result->fetch_all(MYSQLI_ASSOC);
      echo json_encode(['ok'=>true, 'data'=>$data]);
      break;

    case 'createResident':
      $family_id = null;

      if (strtolower($_POST['belongs']) === 'no') {
        $stmt = $mysqli->prepare("INSERT INTO family (family_name, household_number, address) VALUES (?, ?, ?)");
        $nfn = $_POST['new_family_name'];
        $nhn = $_POST['new_household_number'];
        $na = $_POST['new_address'];
        $stmt->bind_param("sss", $nfn, $nhn, $na);
        $stmt->execute();
        $family_id = $stmt->insert_id;
        $stmt->close();
      } else {
        $family_id = intval($_POST['existing_family_id']);
      }

      $stmt = $mysqli->prepare("INSERT INTO person (family_id, first_name, middle_name, last_name, gender, date_of_birth, relationship_to_head, occupation, educational_attainment, contact_number, civil_status, religion) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

      $fn = $_POST['first_name'];
      $mn = $_POST['middle_name'] === '' || $_POST['middle_name'] === 'N/A' ? NULL : $_POST['middle_name'];
      $ln = $_POST['last_name'];
      $g = $_POST['gender'];
      $dob = $_POST['date_of_birth'];
      $rth = $_POST['relationship_to_head']; 
      $o = $_POST['occupation'] === '' ? NULL : $_POST['occupation']; 
      $ea = $_POST['educational_attainment'] === '' ? NULL : $_POST['educational_attainment']; 
      $cn = $_POST['contact_number'] === '' || $_POST['contact_number'] === 'N/A' ? NULL : $_POST['contact_number']; 
      $cs = $_POST['civil_status'] === '' ? NULL : $_POST['civil_status']; 
      $r = $_POST['religion'] === '' ? NULL : $_POST['religion']; 

      $stmt->bind_param("isssssssssss",
        $family_id,
        $fn, $mn, $ln, $g, $dob, $rth, $o, $ea, $cn, $cs, $r
      );
      $stmt->execute();
      $person_id = $mysqli->insert_id;
      $stmt->close();

      if (strtolower($rth) === 'head') {
        $mysqli->query("UPDATE family SET family_head_id=$person_id WHERE family_id=$family_id");
      }

      echo json_encode(['ok'=>true]);
      break;

    case 'updateResident':
      $pid = intval($_POST['person_id']);
      $fid = intval($_POST['existing_family_id']);

      $stmt = $mysqli->prepare("UPDATE person 
          SET family_id=?, first_name=?, middle_name=?, last_name=?, gender=?, date_of_birth=?, relationship_to_head=?, occupation=?, educational_attainment=?, contact_number=?, civil_status=?, religion=? 
          WHERE person_id=?");

      $fn = $_POST['first_name'];
      
      $mn = $_POST['middle_name'] === '' || $_POST['middle_name'] === 'N/A' ? NULL : $_POST['middle_name'];
      $ln = $_POST['last_name'];
      $g = $_POST['gender'];
      $dob = $_POST['date_of_birth'];
      $rth = $_POST['relationship_to_head']; 
      $o = $_POST['occupation'] === '' ? NULL : $_POST['occupation']; 
      $ea = $_POST['educational_attainment'] === '' ? NULL : $_POST['educational_attainment']; 
      $cn = $_POST['contact_number'] === '' || $_POST['contact_number'] === 'N/A' ? NULL : $_POST['contact_number']; 
      $cs = $_POST['civil_status'] === '' ? NULL : $_POST['civil_status']; 
      $r = $_POST['religion'] === '' ? NULL : $_POST['religion']; 
      $stmt->bind_param("isssssssssssi",
        $fid,
        $fn, $mn, $ln, $g, $dob, $rth, $o, $ea, $cn, $cs, $r,
        $pid
      );
      $stmt->execute(); 
      $stmt->close();

      if (strtolower($_POST['relationship_to_head']) === 'head') {
        $mysqli->query("UPDATE family SET family_head_id=".$pid." WHERE family_id=".$fid);
      }

      echo json_encode(['ok'=>true]);
      break;

    case 'deleteResident':
      $pid = intval($_POST['person_id']);
      $mysqli->query("DELETE FROM person WHERE person_id=$pid");
      echo json_encode(['ok'=>true]);
      break;

    case 'checkDuplicateResident':
      $fn = $mysqli->real_escape_string($_POST['first_name']);
      $mn = $mysqli->real_escape_string($_POST['middle_name']);
      $ln = $mysqli->real_escape_string($_POST['last_name']);
      $person_id = intval($_POST['person_id'] ?? 0); // Get the person_id if provided

      // Exclude the current resident if editing
      $q = "SELECT COUNT(*) AS count 
            FROM person 
            WHERE first_name = '$fn' 
              AND middle_name = '$mn' 
              AND last_name = '$ln' 
              AND person_id != $person_id";
      $result = $mysqli->query($q);
      $data = $result->fetch_assoc();

      echo json_encode(['ok' => true, 'isDuplicate' => $data['count'] > 0]);
      break;

    default:
      http_response_code(400);
      echo json_encode(['ok'=>false, 'error'=>'Unknown action.']);
  }
} catch (Exception $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false, 'error'=>'An error occurred: '.$e->getMessage()]);
}
?>