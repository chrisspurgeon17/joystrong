import type { Exercise, TrackingMode } from "./model";
import { exercises as starter } from "./demo";

const groups: {
  muscle: string;
  secondary: string[];
  equipment: string;
  mode: TrackingMode;
  entries: string;
}[] = [
  {
    muscle: "Chest",
    secondary: ["Triceps", "Shoulders"],
    equipment: "Dumbbells",
    mode: "weighted",
    entries: `Incline Dumbbell Press|Lower toward your upper chest, then press smoothly.
Decline Dumbbell Press|Anchor your feet before lowering the weights with control.
Dumbbell Floor Press|Let your upper arms settle gently on the floor between reps.
Dumbbell Fly|Keep a soft elbow bend and stop at a comfortable stretch.
Incline Dumbbell Fly|Keep a steady arc and finish above your chest.
Dumbbell Pullover|Keep your ribs down and move through a comfortable range.`,
  },
  {
    muscle: "Chest",
    secondary: ["Triceps"],
    equipment: "Barbell",
    mode: "weighted",
    entries: `Barbell Bench Press|Plant both feet and lower the bar with control toward your chest.
Incline Barbell Bench Press|Keep your upper back against the bench throughout.
Close-Grip Bench Press|Use a comfortable grip just inside your usual press grip.
Decline Barbell Bench Press|Secure your legs and use safeties or a spotter.`,
  },
  {
    muscle: "Chest",
    secondary: ["Shoulders"],
    equipment: "Bodyweight",
    mode: "bodyweight",
    entries: `Push-Up|Keep a straight line from shoulders to heels.
Incline Push-Up|Use a stable elevated surface and lower your chest toward it.
Knee Push-Up|Keep your hips aligned with your shoulders and knees.
Decline Push-Up|Place your feet on a stable surface and lower slowly.`,
  },
  {
    muscle: "Back",
    secondary: ["Biceps", "Shoulders"],
    equipment: "Cable",
    mode: "weighted",
    entries: `Lat Pulldown|Pull your elbows down and keep your torso steady.
Close-Grip Lat Pulldown|Draw the handle toward your upper chest without rocking.
Seated Cable Row|Reach with control and finish with elbows near your ribs.
Straight-Arm Pulldown|Keep a small elbow bend while drawing the handle toward your thighs.
Cable Face Pull|Pull toward eye level with your elbows moving out.
Single-Arm Cable Row|Keep your chest facing forward as you pull.`,
  },
  {
    muscle: "Back",
    secondary: ["Arms", "Core"],
    equipment: "Dumbbells",
    mode: "weighted",
    entries: `Chest-Supported Dumbbell Row|Rest your chest on an incline bench and draw elbows back.
Bent-Over Dumbbell Row|Hold a steady hip hinge as you row.
Dumbbell Reverse Fly|Raise your arms out to the sides with soft elbows.
Renegade Row|Use stable dumbbells and limit rotation as you pull.`,
  },
  {
    muscle: "Back",
    secondary: ["Arms"],
    equipment: "Pull-up bar",
    mode: "bodyweight",
    entries: `Pull-Up|Pull your elbows toward your sides without swinging.
Chin-Up|Use an underhand grip and lower with control.
Neutral-Grip Pull-Up|Use parallel handles and let your shoulders move naturally.`,
  },
  {
    muscle: "Back",
    secondary: ["Arms"],
    equipment: "Assisted machine",
    mode: "assisted",
    entries: `Assisted Pull-Up|Set assistance you can control through the full movement.
Assisted Chin-Up|Use an underhand grip and lower slowly between reps.`,
  },
  {
    muscle: "Shoulders",
    secondary: ["Triceps", "Upper back"],
    equipment: "Dumbbells",
    mode: "weighted",
    entries: `Arnold Press|Rotate gradually as you press upward.
Dumbbell Lateral Raise|Lift out to the sides without shrugging.
Dumbbell Front Raise|Raise to shoulder height with a steady torso.
Rear Delt Raise|Hinge or use bench support and sweep your arms out.
Dumbbell Shrug|Raise your shoulders straight up and lower slowly.
Seated Neutral-Grip Press|Keep palms facing each other as you press.`,
  },
  {
    muscle: "Shoulders",
    secondary: ["Triceps", "Core"],
    equipment: "Barbell",
    mode: "weighted",
    entries: `Standing Overhead Press|Brace your trunk and press without leaning back.
Landmine Press|Use a secure landmine attachment and press forward and up.
Barbell Shrug|Lift your shoulders toward your ears without rolling them.`,
  },
  {
    muscle: "Arms",
    secondary: ["Forearms"],
    equipment: "Dumbbells",
    mode: "weighted",
    entries: `Hammer Curl|Keep your palms facing each other throughout.
Incline Dumbbell Curl|Keep your upper arms steady against the angle of the bench.
Concentration Curl|Support your upper arm against your inner thigh.
Reverse Dumbbell Curl|Keep your palms down and use a controlled range.
Overhead Dumbbell Triceps Extension|Keep elbows comfortably close as you lower and extend.
Dumbbell Triceps Kickback|Hold your upper arm steady and straighten the elbow.
Lying Dumbbell Triceps Extension|Move at your elbows and keep the weights under control.`,
  },
  {
    muscle: "Arms",
    secondary: ["Forearms"],
    equipment: "Cable",
    mode: "weighted",
    entries: `Rope Triceps Pushdown|Keep your elbows near your sides and straighten your arms.
Cable Curl|Avoid leaning and lower until your arms are comfortably extended.
Overhead Cable Triceps Extension|Use a stable stance and keep your upper arms steady.
Single-Arm Cable Pushdown|Keep your shoulder and elbow position steady.
Reverse-Grip Pushdown|Use a light load that lets your wrists stay neutral.`,
  },
  {
    muscle: "Legs",
    secondary: ["Glutes", "Core"],
    equipment: "Barbell",
    mode: "weighted",
    entries: `Back Squat|Brace before descending and stand with the bar over midfoot.
Front Squat|Keep your elbows lifted as you sit between your hips.
Box Squat|Lower to a stable box under control before standing.
Conventional Deadlift|Set the bar close and push the floor away as you stand.
Sumo Deadlift|Use a comfortable wide stance and keep the bar close.
Barbell Romanian Deadlift|Hinge at your hips and keep the bar near your legs.
Barbell Hip Thrust|Support your upper back and finish with your hips level.
Barbell Good Morning|Use a light load and hinge without rounding your back.`,
  },
  {
    muscle: "Legs",
    secondary: ["Glutes", "Core"],
    equipment: "Dumbbells",
    mode: "weighted",
    entries: `Dumbbell Split Squat|Keep a stable stance and lower straight down.
Dumbbell Step-Up|Use a stable step and drive through the foot on the step.
Dumbbell Walking Lunge|Take controlled steps and keep your front knee tracking with your toes.
Dumbbell Sumo Squat|Choose a comfortable wide stance and lower between your feet.
Dumbbell Calf Raise|Rise through the balls of your feet and lower slowly.
Single-Leg Dumbbell Romanian Deadlift|Keep your hips level while hinging on one leg.
Dumbbell Lateral Lunge|Shift your hips back over the stepping leg.`,
  },
  {
    muscle: "Legs",
    secondary: ["Glutes"],
    equipment: "Machine",
    mode: "weighted",
    entries: `Leg Press|Keep your hips against the seat and control the descent.
Hack Squat|Set your feet securely and keep your back against the pad.
Leg Extension|Align your knee with the pivot and lift smoothly.
Seated Leg Curl|Adjust the pads before curling your heels down.
Lying Leg Curl|Keep hips against the pad as you curl.
Hip Abduction Machine|Move your knees outward without rocking your trunk.
Hip Adduction Machine|Bring your legs together in a controlled range.
Seated Calf Raise|Pause at the top and lower your heels smoothly.`,
  },
  {
    muscle: "Legs",
    secondary: ["Glutes", "Core"],
    equipment: "Bodyweight",
    mode: "bodyweight",
    entries: `Bodyweight Squat|Sit between your hips and stand without rushing.
Glute Bridge|Press through your feet and lift your hips gently.
Single-Leg Glute Bridge|Keep your hips level as you lift.
Lateral Lunge|Shift your weight over the stepping leg and sit back.
Bodyweight Step-Up|Use a stable step and avoid pushing off the trailing foot.
Standing Calf Raise|Use light support for balance and lower slowly.`,
  },
  {
    muscle: "Core",
    secondary: ["Hips", "Shoulders"],
    equipment: "Bodyweight",
    mode: "timed",
    entries: `Forearm Plank|Brace gently and keep your shoulders, hips, and ankles in line.
Side Plank|Stack your shoulders and keep your hips lifted.
Hollow Hold|Use a tucked position if your lower back lifts.
Bird Dog Hold|Reach opposite arm and leg without twisting.
Wall Sit|Choose a comfortable knee angle with your back supported.`,
  },
  {
    muscle: "Core",
    secondary: ["Hips"],
    equipment: "Bodyweight",
    mode: "bodyweight",
    entries: `Bird Dog|Reach opposite arm and leg, then return slowly.
Reverse Crunch|Curl your pelvis toward your ribs without swinging.
Heel Tap|Lower one heel at a time while your trunk stays steady.
Bicycle Crunch|Rotate gently through your upper back.
Mountain Climber|Bring one knee forward at a time without bouncing your hips.`,
  },
  {
    muscle: "Cardio",
    secondary: ["Legs"],
    equipment: "Cardio machine",
    mode: "distance",
    entries: `Treadmill Walk|Start at a comfortable pace with room to adjust the speed.
Treadmill Run|Build speed gradually and use a pace you can sustain.
Stationary Bike|Adjust the seat so your knee stays slightly bent at the bottom.
Rowing Ergometer|Push with your legs before drawing the handle toward you.
Elliptical|Keep your posture upright and use a smooth stride.`,
  },
  {
    muscle: "Cardio",
    secondary: ["Legs"],
    equipment: "None",
    mode: "distance",
    entries: `Outdoor Walk|Pick a route and pace you can maintain comfortably.
Outdoor Run|Start easy and leave room to slow down as needed.
Outdoor Cycling|Choose a route and resistance you can sustain.`,
  },
  {
    muscle: "Mobility",
    secondary: ["Hips", "Shoulders"],
    equipment: "None",
    mode: "bodyweight",
    entries: `Arm Circles|Start with small circles and increase only as comfortable.
Cat Cow|Alternate gently between rounding and extending your back.
Thoracic Rotation|Rotate through your upper back without forcing your neck.
Ankle Rock|Keep your heel down and guide your knee forward.
Hip Circles|Use support for balance and move slowly.
Bodyweight Hip Hinge|Push your hips back with soft knees and an even stance.`,
  },
  {
    muscle: "Stretching",
    secondary: ["Hips", "Legs"],
    equipment: "None",
    mode: "timed",
    entries: `Half-Kneeling Hip Flexor Stretch|Gently tuck your pelvis and shift forward a little.
Seated Hamstring Stretch|Hinge at your hips until you feel a mild stretch.
Standing Calf Stretch|Keep the back heel on the floor and lean forward gently.
Figure Four Stretch|Rest an ankle over the opposite thigh and draw your legs in gently.
Child's Pose|Sit your hips back as far as comfortable and breathe steadily.
Doorway Chest Stretch|Rest your forearm against the frame and gently rotate away.`,
  },
];
export const catalog: Exercise[] = [
  ...starter.map((item): Exercise => ({
    ...item,
    mode: item.equipment === "Bodyweight" ? "bodyweight" : "weighted",
    secondaryMuscles: item.muscle === "Legs" ? ["Glutes", "Core"] : ["Core"],
  })),
  ...groups.flatMap(({ entries, ...group }) =>
    entries.split("\n").map((line): Exercise => {
      const [name, cue] = line.split("|");
      return {
        muscle: group.muscle,
        equipment: group.equipment,
        mode: group.mode,
        secondaryMuscles: group.secondary,
        id:
          "catalog-" +
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/-$/, ""),
        name,
        cue,
      };
    }),
  ),
];
