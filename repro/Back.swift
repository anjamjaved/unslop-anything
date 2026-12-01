import UIKit
class VC: UIViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
        navigationController!.interactivePopGestureRecognizer!.isEnabled = false
        navigationItem.hidesBackButton = true
        navigationItem.setHidesBackButton(true, animated: false)
    }
}
