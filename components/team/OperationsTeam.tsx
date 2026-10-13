import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBullseye,
  faChalkboardTeacher,
  faDesktop,
  faHandshake,
} from "@fortawesome/free-solid-svg-icons";

const OPERATIONS_TEAM = [
  {
    name: "Academy Leadership",
    role: "Chief Vision & Program Direction",
    description: "Sets the strategic direction for Lighthouse Intel Academy, ensuring every programme aligns with our mission of producing job-ready, confident tech professionals.",
    icon: <FontAwesomeIcon icon={faBullseye} className="text-2xl" />,
  },
  {
    name: "Tech Training Leads",
    role: "Curriculum & Instruction Oversight",
    description: "Experienced instructors who design our hands-on, project-based curriculum across Basic, Master, and Professional tracks.",
    icon: <FontAwesomeIcon icon={faChalkboardTeacher} className="text-2xl" />,
  },
  {
    name: "IT Administrators",
    role: "Facilities, Systems & Student Support",
    description: "Keep our labs running, manage networks and systems, and ensure every student gets the support they need from day one.",
    icon: <FontAwesomeIcon icon={faDesktop} className="text-2xl" />,
  },
  {
    name: "Student Success Team",
    role: "Admissions, Mentoring & Career Support",
    description: "From registration and payments to portfolio reviews and graduation, we walk alongside every student's journey.",
    icon: <FontAwesomeIcon icon={faHandshake} className="text-2xl" />,
  },
];

export function OperationsTeam() {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold text-gray-900">Operations & Leadership</h2>
          <p className="text-gray-500 mt-2 max-w-2xl mx-auto">
            Beyond the instructors, a dedicated team keeps the academy running smoothly — from strategy and curriculum to labs and student support.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {OPERATIONS_TEAM.map((member, i) => (
            <div key={i} className="bg-primary text-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-14 h-14 bg-accent/20 rounded-2xl flex items-center justify-center text-2xl mb-4">
                {member.icon}
              </div>
              <h3 className="font-bold text-lg mb-1">{member.name}</h3>
              <p className="text-accent text-sm font-medium mb-3">{member.role}</p>
              <p className="text-slate-100 text-sm leading-relaxed">{member.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
